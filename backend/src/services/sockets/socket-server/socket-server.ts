import http, { Server } from 'http';
import io from 'socket.io';
import { Logger } from '../../../api/shared/utils/logger';
import { config, getHostDomain } from '../../../config/environment';
import mongoose from 'mongoose';
import { createHash } from 'crypto';
import { ArchiveContent, UserArchive, UserOutfit } from '../../../api/v1/archive/archive.model';

const MirrorSnapshot = mongoose.models.MirrorSnapshot || mongoose.model('MirrorSnapshot', new mongoose.Schema({
  _id: String,
  selectedItems: { type: [mongoose.Schema.Types.Mixed], default: [] },
  availableItems: { type: [mongoose.Schema.Types.Mixed], default: [] },
  cameraRequested: { type: Boolean, default: false },
  launch: { type: Boolean, default: false },
  outfitIndex: Number,
  activeGarmentCategory: String,
  garmentBrowsingMode: Boolean,
  currentGarmentIndex: Number,
  activeCarouselType: String,
  activeCarouselItemId: String,
  carouselIndex: Number,
  selectedBoardId: String,
  selectedOutfitId: String,
  informationPanelOpen: Boolean,
  informationPanelPosition: { type: String, enum: ['right', 'left', 'top', 'bottom'], default: 'right' },
  currentInteractionMode: String,
  lastVoiceCommand: String,
  updatedAt: Number,
  clientUpdatedAt: Number,
  source: String
}, { versionKey: false, collection: 'mirror_snapshots' }));


export class SocketServer {
  private logger: Logger = new Logger();
  public io!: io.Server;
  private mirrorState: any = {
    selectedItems: [], cameraRequested: false, launch: false, updatedAt: 0,
    informationPanelOpen: true, informationPanelPosition: 'right', currentInteractionMode: 'normal',
    garmentBrowsingMode: false, activeGarmentCategory: null, activeCarouselType: null,
    currentGarmentIndex: -1, carouselIndex: 0, selectedBoardId: null, selectedOutfitId: null
  };
  private desktopSockets = new Set<string>();
  private archiveRevisions = new Map<string, number>();
  private pendingMirrorCommands = new Map<string, { requester: string; targets: Set<string>; timer: NodeJS.Timeout }>();

  constructor() {
  }

  /**
   * Start the Socket Server.
   *
   * @param {http.Server} server
   */
  public async start(server: http.Server) {
    try {
      const savedState: any = await MirrorSnapshot.findById('shared-mirror').lean();
      if (savedState) {
        delete savedState.availableItems;
        this.mirrorState = { ...savedState, launch: false, cameraRequested: false };
      }
      await MirrorSnapshot.updateOne({ _id: 'shared-mirror' }, { $unset: { availableItems: 1 } });
      // create socket io server
      this.io = new io.Server(server, { path: "/socket.io", cors: { origin: "*" } });

      // register events on connect
      this.onConnect();

      this.logger.success(`Sockets are established on path: ${getHostDomain()}`);

    } catch (e) {
      this.logger.error('Socket server failed to start', e);
    }
  }

  //#region Private methods

  /**
   * On server connection.
   */
  private onConnect() {
    this.io.on('connection', socket => {
      this.logger.debug('Connection event triggered');
      this.logger.debug("New client has connected");
      //emit welcome message from server to user
      // handshake verify function
      socket.emit("welcome", {
        message: "connection was successful",
      });
      socket.emit('mirror:state', this.mirrorState);
      this.onSubscribe(socket);
      this.onUnsubscribe(socket);
      this.onDisconnecting(socket);
      this.onClientEvent(socket);
    });
  }

  /**
   * On subscribe to a channel.
   *
   * @param {io.Socket} socket
   */
  private onSubscribe(socket: io.Socket): void {
    socket.on('subscribe', (data: any) => {
      this.logger.debug('subscribe');
    });
  }

  /**
   * On unsubscribe from a channel.
   *
   * @param {io.Socket} socket
   */
  private onUnsubscribe(socket: io.Socket): void {
    socket.on('unsubscribe', (data: any) => {
      this.logger.debug('unsubscribe');
    });
  }

  /**
   * On socket disconnecting.
   *
   * @param {io.Socket} socket
   */
  private onDisconnecting(socket: io.Socket): void {
    socket.on('disconnect', () => {
      this.desktopSockets.delete(socket.id);
      for (const [requestId, pending] of this.pendingMirrorCommands) {
        pending.targets.delete(socket.id);
        if (!pending.targets.size) {
          clearTimeout(pending.timer);
          this.pendingMirrorCommands.delete(requestId);
          this.io.to(pending.requester).emit('mirror:command:ack', { requestId, received: false, error: 'mirror-unavailable' });
        }
      }
    });
    socket.on('disconnecting', (reason: any) => {
      this.logger.debug('disconnecting');
    });
  }

  /**
   * On client events.
   *
   * @param {io.Socket} socket
   */
  private onClientEvent(socket: io.Socket): void {
    socket.on('client:event', (data: any) => {
      if (!data || typeof data.event !== 'string') return;
      if (data.event === 'mirror:join') {
        const role = data.data?.role;
        if (role === 'desktop') this.desktopSockets.add(socket.id);
        else if (role === 'mobile') this.desktopSockets.delete(socket.id);
        socket.emit('mirror:state', this.mirrorState);
        if (typeof data.data?.userId === 'string') void this.emitArchiveState(data.data.userId, socket.id);
        return;
      }
      if (data.event === 'mirror:state:update' && data.data && typeof data.data === 'object') {
        const clientUpdatedAt = Number(data.data.updatedAt) || 0;
        if (clientUpdatedAt && clientUpdatedAt < Number(this.mirrorState.clientUpdatedAt || 0)) return;
        const launch = data.data.launch === true;
        this.mirrorState = { ...this.mirrorState, ...data.data, launch: false, clientUpdatedAt: clientUpdatedAt || Date.now(), updatedAt: Date.now() };
        void MirrorSnapshot.updateOne({ _id: 'shared-mirror' }, { $set: this.mirrorState }, { upsert: true }).catch(error => {
          this.logger.error('Could not persist shared mirror state', error);
        });
        this.io.emit('mirror:state', { ...this.mirrorState, launch });
        return;
      }
      if (data.event === 'mirror:command' && data.data && typeof data.data === 'object') {
        const command = data.data;
        if (command.action !== 'open-entity') {
          this.io.emit('mirror:command', command);
          return;
        }
        const requestId = typeof command.requestId === 'string' ? command.requestId : '';
        const userId = typeof command.userId === 'string' ? command.userId : 'default';
        const entityType = command.entityType;
        const entityId = typeof command.entityId === 'string' ? command.entityId : '';
        if (!requestId || !entityId || !['piece', 'outfit', 'board'].includes(entityType)) return;
        if (this.pendingMirrorCommands.has(requestId)) return;
        void this.validateAndForwardOpen(socket, { requestId, userId, entityType, entityId });
        return;
      }
      if (data.event === 'mirror:command:ack' && data.data && typeof data.data.requestId === 'string') {
        const pending = this.pendingMirrorCommands.get(data.data.requestId);
        if (!pending || !pending.targets.has(socket.id)) return;
        clearTimeout(pending.timer);
        this.pendingMirrorCommands.delete(data.data.requestId);
        this.io.to(pending.requester).emit('mirror:command:ack', { requestId: data.data.requestId, received: data.data.received === true, error: data.data.received === true ? undefined : 'entity-not-found' });
        return;
      }
      if (data.event === 'archive:state:update' && data.data && typeof data.data === 'object') {
        const userId = typeof data.data.userId === 'string' ? data.data.userId : 'default';
        void this.emitArchiveState(userId);
        return;
      }
      if (data.event === 'archive:save-look' && data.data && Array.isArray(data.data.itemIds)) {
        const userId = typeof data.data.userId === 'string' ? data.data.userId : 'default';
        const ids = [...new Set(data.data.itemIds.filter((id: unknown) => typeof id === 'string'))];
        void ArchiveContent.find({ _id: { $in: ids } }).lean().then(async items => {
          if (!items.length || items.length !== ids.length) return;
          const key = `look-${ids.slice().sort().join('-')}`;
          const look = { key, title: items.map(item => item.name).join(' + '), note: items.map(item => item.type).join(' · '), itemIds: ids, image: items[0].image };
          const garments = items.filter(item => item.type === 'garment');
          if (garments.length !== items.length) return;
          const outfit = await UserOutfit.findOneAndUpdate({ userId, legacyKey: key }, { $setOnInsert: {
            _id: `mirror-outfit-${createHash('sha1').update(key).digest('hex').slice(0, 20)}`,
            userId, legacyKey: key, name: look.title.slice(0, 100), description: 'Saved from the Smart Mirror', garmentIds: ids, coverImage: items[0].image,
          } }, { upsert: true, new: true, setDefaultsOnInsert: true });
          await UserArchive.findByIdAndUpdate(userId, { $addToSet: { savedLooks: look }, $setOnInsert: { _id: userId } }, { upsert: true, new: true, setDefaultsOnInsert: true }).lean();
          await this.emitArchiveState(userId);
        }).catch(error => this.logger.error('Could not save mirror look', error));
        return;
      }
      this.io.emit(data.event, data.data);
    });
  }

  private async emitArchiveState(userId: string, socketId?: string): Promise<void> {
    const revision = socketId ? undefined : (this.archiveRevisions.get(userId) || 0) + 1;
    if (revision !== undefined) this.archiveRevisions.set(userId, revision);
    try {
      const [archive, outfits] = await Promise.all([
        UserArchive.findById(userId).lean(),
        UserOutfit.find({ userId }).sort({ updatedAt: -1 }).lean()
      ]);
      if (revision !== undefined && this.archiveRevisions.get(userId) !== revision) return;
      const state = { ...(archive || { _id: userId, likedIds: [], savedItemIds: [], wardrobeItemIds: [], savedLooks: [], boards: [] }), userId, outfits: outfits.map((item: any) => ({ ...item, id: String(item._id) })) };
      if (socketId) this.io.to(socketId).emit('archive:state', state);
      else this.io.emit('archive:state', state);
    } catch (error) { this.logger.error('Could not load shared archive state', error); }
  }

  private async validateAndForwardOpen(socket: io.Socket, request: { requestId: string; userId: string; entityType: string; entityId: string }): Promise<void> {
    try {
      const { entityType, entityId, userId, requestId } = request;
      const exists = entityType === 'piece'
        ? Boolean(await ArchiveContent.exists({ _id: entityId, type: 'garment' }))
        : entityType === 'outfit'
          ? Boolean(await UserOutfit.exists({ _id: entityId, userId }))
          : Boolean(await UserArchive.exists({ _id: userId, 'boards.id': entityId }));
      if (!exists) { socket.emit('mirror:command:ack', { requestId, received: false, error: 'entity-not-found' }); return; }
      const targets = new Set([...this.desktopSockets].filter(id => id !== socket.id));
      if (!targets.size) { socket.emit('mirror:command:ack', { requestId, received: false, error: 'mirror-unavailable' }); return; }
      const timer = setTimeout(() => {
        this.pendingMirrorCommands.delete(requestId);
        this.io.to(socket.id).emit('mirror:command:ack', { requestId, received: false, error: 'mirror-timeout' });
      }, 12000);
      this.pendingMirrorCommands.set(requestId, { requester: socket.id, targets, timer });
      const command = { action: 'open-entity', entityType, entityId, requestId, userId };
      for (const target of targets) this.io.to(target).emit('mirror:command', command);
    } catch (error) {
      this.logger.error('Could not validate mirror open request', error);
      socket.emit('mirror:command:ack', { requestId: request.requestId, received: false, error: 'entity-not-found' });
    }
  }
  //#endregion Private methods
  // --------------------------------

}

