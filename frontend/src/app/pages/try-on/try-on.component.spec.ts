import { TryOnComponent } from './try-on.component';
import { WardrobeItem } from '../../global/models/wardrobe-item.model';

describe('TryOnComponent archive browsing', () => {
  const garments: WardrobeItem[] = [
    { id: 'tee-1', name: 'Forest Tee', designer: 'Studio A', category: 'Clothing', slot: 'upper', color: 'Forest', price: '', image: '', saved: true },
    { id: 'trousers-1', name: 'Wide Trousers', designer: 'Studio A', category: 'Clothing', slot: 'lower', color: 'Charcoal', price: '', image: '', saved: false }
  ];

  const createComponent = (): TryOnComponent => {
    const component = Object.create(TryOnComponent.prototype) as TryOnComponent;
    Object.assign(component, {
      archiveView: 'items',
      archiveBoards: [],
      archiveOutfits: [],
      archiveLooks: [],
      activeArchiveBoardId: null,
      archivePanelOpen: false,
      informationPosition: 'right',
      archiveItemsLoaded: true,
      archiveItems: garments,
      savedLookKeys: new Set<string>(),
      archiveItemIds: new Set(['tee-1']),
      selectedItems: [],
      confirmedArchiveItemIds: new Set<string>(),
      recommendationPanelOpen: false,
      recommendationPreviewItem: null,
      recommendationIndex: -1,
      informationPanelOpen: true,
      informationPanelPosition: 'right',
      interactionMode: 'normal',
      activeCarouselType: null,
      garmentBrowsingMode: false,
      activeGarmentCategory: null,
      lastVoiceCommand: '',
      cameraActive: false,
      sockets: { publish: jasmine.createSpy('publish') },
      archiveSwipeIndex: -1,
      cameraZoomTarget: null,
      videoWidth: 1280,
      videoHeight: 720,
      poseLandmarks: [],
      faceLandmarks: [],
      dwellStartedAt: 0,
      dwellAnchorPoint: null,
      dwellCooldownUntil: 0,
      dwellProgress: 0,
      dwellPoint: null
    });
    return component;
  };

  it('zooms to a spoken body area and restores the normal camera view', () => {
    const component = createComponent();
    const speechOutput = spyOn(window.speechSynthesis, 'speak');

    (component as any).handleVoiceCommand('zoom on the shoes');

    expect(component.cameraZoomTarget).toBe('shoes');
    expect(component.cameraZoomLabel).toBe('SHOES');
    expect(component.cameraTransform).toContain('scale(2.2)');
    expect(speechOutput).not.toHaveBeenCalled();

    (component as any).handleVoiceCommand('zoom out');

    expect(component.cameraZoomTarget).toBeNull();
    expect(component.cameraTransform).toBe('scaleX(-1)');
  });

  it('accepts French zoom commands for the mirror', () => {
    const component = createComponent();
    spyOn<any>(component, 'speak').and.stub();

    (component as any).handleVoiceCommand('zoome sur les chaussures');
    expect(component.cameraZoomTarget).toBe('shoes');

    (component as any).handleVoiceCommand('dézoome');
    expect(component.cameraZoomTarget).toBeNull();
  });

  it('moves and opens the information panel to each requested screen edge', () => {
    const component = createComponent();
    Object.assign(component, { informationPanelOpen: false });
    spyOn<any>(component, 'speak').and.stub();

    for (const position of ['left', 'right', 'top', 'bottom'] as const) {
      (component as any).handleVoiceCommand(`move the information panel to the ${position}`);

      expect(component.informationPosition).toBe(position);
      expect(component.informationPanelOpen).toBeTrue();
    }
  });

  it('accepts French commands to reposition the information panel', () => {
    const component = createComponent();
    spyOn<any>(component, 'speak').and.stub();

    (component as any).handleVoiceCommand('déplace les infos à gauche');
    expect(component.informationPosition).toBe('left');

    (component as any).handleVoiceCommand('mets les informations en bas');
    expect(component.informationPosition).toBe('bottom');
  });

  it('opens the archive on saved pieces rather than all catalogue garments', () => {
    const component = createComponent();

    expect(component.archiveSwipeEntries.map(entry => entry.name)).toEqual(['Forest Tee']);
  });

  it('restores the same board and browsing index when an Outfit detail closes', () => {
    const component = createComponent();
    const baseline = [{ id: 'existing', name: 'Existing piece', category: 'top', color: '', image: '' }];
    Object.assign(component, {
      archiveView: 'board', archivePanelOpen: true, activeArchiveBoardId: 'board-1', archiveSwipeIndex: 2,
      activeInformationContent: { type: 'board', id: 'board-1', name: 'Weekend Edit' },
      selectedItems: baseline
    });
    const snapshot = (component as any).captureNavigationSnapshot();
    (component as any).archiveNavigationHistory = [snapshot];
    Object.assign(component, {
      archiveView: 'outfits', activeArchiveBoardId: null, archiveSwipeIndex: 0,
      activeInformationContent: { type: 'outfit', id: 'outfit-1', name: 'Evening Look' },
      selectedItems: [{ id: 'garment-1', name: 'Jacket', category: 'outerwear', color: '', image: '' }]
    });
    spyOn<any>(component, 'refreshCurrentItemAfterArchiveChange').and.stub();

    component.closeSelectedDetail();

    expect(component.archiveView).toBe('board');
    expect(component.activeArchiveBoardId).toBe('board-1');
    expect(component.archiveSwipeIndex).toBe(2);
    expect(component.activeInformationContent).toEqual({ type: 'board', id: 'board-1', name: 'Weekend Edit' });
    expect(component.selectedItems).toEqual(baseline);
  });

  it('closes the whole archive and restores the normal mirror selection', () => {
    const component = createComponent();
    const baseline = [{ id: 'normal-piece', name: 'Normal piece', category: 'top', color: '', image: '' }];
    Object.assign(component, { selectedItems: baseline, archivePanelOpen: false, informationPanelOpen: false, archiveView: 'items' });
    (component as any).archiveSessionSnapshot = (component as any).captureNavigationSnapshot();
    Object.assign(component, {
      archivePanelOpen: true, informationPanelOpen: true, archiveView: 'outfits',
      activeInformationContent: { type: 'outfit', id: 'outfit-1', name: 'Evening Look' },
      selectedItems: [{ id: 'outfit-piece', name: 'Outfit piece', category: 'top', color: '', image: '' }]
    });
    spyOn<any>(component, 'refreshCurrentItemAfterArchiveChange').and.stub();

    component.closeArchive();

    expect(component.archivePanelOpen).toBeFalse();
    expect(component.activeInformationContent).toBeNull();
    expect(component.selectedItems).toEqual(baseline);
  });

  it('requires the Mirror wake word for every spoken command', () => {
    const component = createComponent();
    const command = spyOn<any>(component, 'handleVoiceCommand').and.stub();

    (component as any).handleRecognizedVoice('open my boards');
    expect(command).not.toHaveBeenCalled();

    (component as any).handleRecognizedVoice('Mirror open my boards');
    expect(command).toHaveBeenCalledOnceWith('open my boards', 'Mirror open my boards');
  });

  it('anchors the dwell ring to the mirrored wrist and toggles after one second', () => {
    const component = createComponent();
    const pose: any[] = [];
    pose[15] = { x: 0.18, y: 0.42, visibility: 0.9 };
    (component as any).detectHandDwell(pose, 1000);

    expect(component.dwellPoint).toEqual({ x: 0.18, y: 0.42 });
    expect(component.dwellProgress).toBe(0);
    (component as any).detectHandDwell(pose, 2000);

    expect(component.informationPanelOpen).toBeFalse();
    expect(component.dwellPoint).toBeNull();
    expect(component.dwellProgress).toBe(0);
  });

  it('previews the first saved piece when opening the archive', () => {
    const component = createComponent();
    const preview = spyOn<any>(component, 'previewArchiveEntry').and.stub();
    spyOn<any>(component, 'askVoiceQuestion').and.stub();
    spyOn<any>(component, 'setGestureFeedback').and.stub();

    component.openArchiveView('items');

    expect(component.archiveSwipeIndex).toBe(0);
    expect(preview).toHaveBeenCalledWith(jasmine.objectContaining({ name: 'Forest Tee' }));
  });

  it('previews the first saved outfit when opening outfits', () => {
    const component = createComponent();
    Object.assign(component, {
      archiveOutfits: [{ id: 'outfit-1', name: 'Weekend Layers', garmentIds: ['trousers-1'] }]
    });
    const preview = spyOn<any>(component, 'previewArchiveEntry').and.stub();
    spyOn<any>(component, 'askVoiceQuestion').and.stub();
    spyOn<any>(component, 'setGestureFeedback').and.stub();

    component.openArchiveView('outfits');

    expect(component.archiveSwipeIndex).toBe(0);
    expect(preview).toHaveBeenCalledWith(jasmine.objectContaining({ name: 'Weekend Layers' }));
  });

  it('preserves the current archive location when hiding and reopening information', () => {
    const component = createComponent();
    const pendingQuestion = { prompt: 'Keep this outfit?', onYes: () => undefined, onNo: () => undefined };
    Object.assign(component, {
      informationPanelOpen: true,
      archivePanelOpen: true,
      archiveView: 'outfits',
      archiveSwipeIndex: 1,
      pendingVoiceQuestion: pendingQuestion,
      voiceQuestion: pendingQuestion.prompt
    });
    spyOn<any>(component, 'speak').and.stub();

    (component as any).handleVoiceCommand('close information');
    expect(component.informationPanelOpen).toBeFalse();
    expect(component.archivePanelOpen).toBeTrue();
    expect(component.archiveView).toBe('outfits');
    expect(component.archiveSwipeIndex).toBe(1);
    expect((component as any).pendingVoiceQuestion).toBe(pendingQuestion);

    (component as any).handleVoiceCommand('open information');
    expect(component.informationPanelOpen).toBeTrue();
    expect(component.archivePanelOpen).toBeTrue();
    expect(component.archiveView).toBe('outfits');
    expect(component.archiveSwipeIndex).toBe(1);
    expect((component as any).pendingVoiceQuestion).toBe(pendingQuestion);
  });

  it('puts the first recommendation on the mirror when recommendations open', () => {
    const component = createComponent();
    spyOn<any>(component, 'getSearchTerms').and.returnValue(['forest']);
    spyOn<any>(component, 'matchesArchiveItem').and.returnValue(true);
    spyOn<any>(component, 'askVoiceQuestion').and.stub();
    spyOn<any>(component, 'setGestureFeedback').and.stub();

    (component as any).searchArchive('forest tee');

    expect(component.recommendationPanelOpen).toBeTrue();
    expect(component.recommendationIndex).toBe(0);
    expect(component.isRecommendationOnMirror(garments[0])).toBeTrue();
  });

  it('resolves board garments and outfits into swipeable garment groups', () => {
    const component = createComponent();
    Object.assign(component, {
      archiveView: 'board',
      activeArchiveBoardId: 'board-1',
      archiveOutfits: [{
        id: 'outfit-1',
        name: 'Weekend Layers',
        garmentIds: ['tee-1', 'trousers-1']
      }],
      archiveBoards: [{
        id: 'board-1',
        name: 'Weekend Edit',
        items: [
          { entityType: 'garment', entityId: 'tee-1', position: 0 },
          { entityType: 'outfit', entityId: 'outfit-1', position: 1 }
        ]
      }]
    });

    const entries = component.archiveSwipeEntries;
    expect(entries.map(entry => entry.name)).toEqual(['Forest Tee', 'Weekend Layers']);
    expect(entries[1].items.map(item => item.id)).toEqual(['tee-1', 'trousers-1']);
  });

  it('asks where to save a spoken archive item and resolves a named board', () => {
    const component = createComponent();
    Object.assign(component, {
      archiveBoards: [{ id: 'board-1', name: 'Weekend Edit' }]
    });
    spyOn<any>(component, 'speak').and.stub();
    const commit = spyOn<any>(component, 'commitArchiveSave').and.stub();

    (component as any).handleVoiceCommand('save the Forest Tee in my archive');

    expect((component as any).pendingArchiveSave).toEqual({ kind: 'item', item: garments[0] });
    expect(component.voiceQuestion).toContain('Where should I save Forest Tee?');

    (component as any).handleVoiceCommand('Weekend Edit board');

    expect(commit).toHaveBeenCalledWith(
      { kind: 'item', item: garments[0] },
      { type: 'board', board: { id: 'board-1', name: 'Weekend Edit' } }
    );
  });

  it('captures the current mirror look as an outfit and accepts My Outfits', () => {
    const component = createComponent();
    Object.assign(component, {
      selectedItems: [{
        id: 'tee-1',
        name: 'Forest Tee',
        category: 'Clothing',
        color: 'Forest',
        image: ''
      }]
    });
    spyOn<any>(component, 'speak').and.stub();
    const commit = spyOn<any>(component, 'commitArchiveSave').and.stub();

    (component as any).handleVoiceCommand('save this outfit in my archive');

    expect((component as any).pendingArchiveSave).toEqual({
      kind: 'outfit',
      itemIds: ['tee-1'],
      name: 'Forest Tee'
    });
    expect(component.voiceQuestion).toContain('My Outfits');

    (component as any).handleVoiceCommand('My Outfits');

    expect(commit).toHaveBeenCalledWith(
      { kind: 'outfit', itemIds: ['tee-1'], name: 'Forest Tee' },
      { type: 'outfits' }
    );
  });

  it('accepts a spoken save destination when prefixed by the wake word', () => {
    const component = createComponent();
    const save = { kind: 'item', item: garments[0] };
    Object.assign(component, {
      archiveBoards: [{ id: 'board-1', name: 'Weekend Edit' }],
      pendingArchiveSave: save,
      pendingArchiveSavePrompted: true,
      pendingVoiceResponseExpiresAt: Date.now() + 30_000
    });
    spyOn<any>(component, 'speak').and.stub();
    const commit = spyOn<any>(component, 'commitArchiveSave').and.stub();

    (component as any).handleRecognizedVoice('Mirror Weekend Edit');

    expect(commit).toHaveBeenCalledWith(
      save,
      { type: 'board', board: { id: 'board-1', name: 'Weekend Edit' } }
    );
  });

  it('keeps the save destination pending after an invalid choice', () => {
    const component = createComponent();
    Object.assign(component, {
      pendingArchiveSave: { kind: 'item', item: garments[0] }
    });
    spyOn<any>(component, 'speak').and.stub();

    (component as any).handleVoiceCommand('somewhere else');

    expect((component as any).pendingArchiveSave).toEqual({ kind: 'item', item: garments[0] });
    expect(component.voiceStatus).toContain('My archive');
  });

  it('browses trousers without replacing the selected top and can restore the original trousers', () => {
    const component = createComponent();
    const secondTrouser: WardrobeItem = { id: 'trousers-2', name: 'Tailored Pants', designer: 'Studio B', category: 'Clothing', slot: 'lower', color: 'Navy', price: '', image: '', saved: false };
    Object.assign(component, {
      archiveItems: [...garments, secondTrouser],
      selectedItems: [{ id: 'tee-1', name: 'Forest Tee', category: 'Clothing', slot: 'upper', color: 'Forest', image: '' }, { id: 'trousers-1', name: 'Wide Trousers', category: 'Clothing', slot: 'lower', color: 'Charcoal', image: '' }]
    });
    spyOn<any>(component, 'speak').and.stub();

    (component as any).handleVoiceCommand('let me change my pants');
    expect(component.garmentBrowsingMode).toBeTrue();
    expect(component.selectedItems.map(item => item.id)).toEqual(['tee-1', 'trousers-1']);
    component.previewGarmentFromControl(1);
    expect(component.selectedItems.map(item => item.id)).toEqual(['tee-1', 'trousers-2']);
    (component as any).handleVoiceCommand('cancel');
    expect(component.garmentBrowsingMode).toBeFalse();
    expect(component.selectedItems.map(item => item.id)).toEqual(['tee-1', 'trousers-1']);
  });

  it('moves the information panel with a voice command and updates the shared state', () => {
    const component = createComponent();
    spyOn<any>(component, 'speak').and.stub();

    (component as any).handleVoiceCommand('display my information on the left side');

    expect(component.informationPanelPosition).toBe('left');
    expect((component as any).sockets.publish).toHaveBeenCalledWith('mirror:state:update', jasmine.objectContaining({ informationPanelPosition: 'left', source: 'desktop' }));
  });

  it('navigates and selects actual boards in the carousel', () => {
    const component = createComponent();
    spyOn<any>(component, 'refreshArchiveItems').and.returnValue(true);
    Object.assign(component, {
      archiveBoards: [{ id: 'board-1', name: 'Weekend Edit', items: [{ entityType: 'garment', entityId: 'tee-1' }] }, { id: 'board-2', name: 'Studio Looks', itemIds: ['trousers-1'] }]
    });

    (component as any).openPersonalCarousel('boards');
    component.navigateCarousel(1);
    expect(component.activeCarouselItemId).toBe('board-2');
    expect(component.carouselItems.map(item => item.name)).toEqual(['Weekend Edit', 'Studio Looks']);
  });

  it('opens the Boards-only carousel from the spoken boards command', () => {
    const component = createComponent();
    spyOn<any>(component, 'refreshArchiveItems').and.returnValue(true);
    spyOn<any>(component, 'speak').and.stub();
    Object.assign(component, {
      archiveBoards: [{ id: 'board-1', name: 'Weekend Edit' }],
      archiveOutfits: [{ id: 'outfit-1', name: 'Evening Look', garmentIds: ['tee-1'] }]
    });

    (component as any).handleVoiceCommand('open my boards');

    expect(component.activeCarouselType).toBe('boards');
    expect(component.carouselItems.map(item => item.kind)).toEqual(['board']);
  });

  it('opens the Outfits-only carousel and mixes only outfits and boards in full Archive', () => {
    const component = createComponent();
    spyOn<any>(component, 'refreshArchiveItems').and.returnValue(true);
    Object.assign(component, {
      archiveBoards: [{ id: 'board-1', name: 'Weekend Edit' }],
      archiveOutfits: [{ id: 'outfit-1', name: 'Evening Look', garmentIds: ['tee-1'] }]
    });

    (component as any).openPersonalCarousel('outfits');
    expect(component.carouselItems.map(item => item.kind)).toEqual(['outfit']);

    (component as any).openPersonalCarousel('archive');
    expect(component.archiveView).toBe('archive');
    expect(component.carouselItems.map(item => item.kind)).toEqual(['outfit', 'board']);
  });

  it('opens the currently highlighted Board or Outfit from a spoken this/these command', () => {
    const component = createComponent();
    spyOn<any>(component, 'speak').and.stub();
    Object.assign(component, {
      archiveBoards: [{ id: 'board-1', name: 'Weekend Edit' }],
      archiveOutfits: [{ id: 'outfit-1', name: 'Evening Look', garmentIds: ['tee-1'] }]
    });
    const select = spyOn(component, 'selectCarouselItem');

    Object.assign(component, { activeCarouselType: 'boards', carouselIndex: 0 });
    (component as any).handleVoiceCommand('open these boards');
    expect(select).toHaveBeenCalledWith(jasmine.objectContaining({ id: 'board-1', kind: 'board' }));

    select.calls.reset();
    Object.assign(component, { activeCarouselType: 'outfits', carouselIndex: 0 });
    (component as any).handleVoiceCommand('open this outfit');
    expect(select).toHaveBeenCalledWith(jasmine.objectContaining({ id: 'outfit-1', kind: 'outfit' }));
  });

  it('swipes through the current Board contents and restores that Board after closing an Outfit detail', () => {
    const component = createComponent();
    Object.assign(component, {
      archiveBoards: [{ id: 'board-1', name: 'Weekend Edit', items: [
        { entityType: 'garment', entityId: 'tee-1', position: 0 },
        { entityType: 'outfit', entityId: 'outfit-1', position: 1 }
      ] }],
      archiveOutfits: [{ id: 'outfit-1', name: 'Evening Look', garmentIds: ['trousers-1'] }],
      archiveView: 'board', archivePanelOpen: true, activeArchiveBoardId: 'board-1',
      activeInformationContent: { type: 'board', id: 'board-1', name: 'Weekend Edit' },
      archiveSwipeIndex: 0, selectedItems: [], cameraActive: true,
      archiveNavigationHistory: [], archiveSessionSnapshot: null
    });

    (component as any).advanceArchiveItem(1);
    expect(component.archiveSwipeIndex).toBe(1);
    expect(component.selectedItems.map(item => item.id)).toEqual(['trousers-1']);

    const entry = component.archiveSwipeEntries[1];
    component.selectArchiveEntry(entry, 1);
    expect(component.activeInformationContent).toEqual({ type: 'outfit', id: 'outfit-1', name: 'Evening Look' });
    component.closeSelectedDetail();
    expect(component.archiveView).toBe('board');
    expect(component.activeArchiveBoardId).toBe('board-1');
    expect(component.archiveSwipeIndex).toBe(1);
    expect(component.activeInformationContent).toEqual({ type: 'board', id: 'board-1', name: 'Weekend Edit' });
  });

  it('opens the selected Board from its carousel and returns to the same Board card', () => {
    const component = createComponent();
    spyOn<any>(component, 'refreshArchiveItems').and.returnValue(true);
    spyOn<any>(component, 'setCurrentItem').and.stub();
    spyOn<any>(component, 'speak').and.stub();
    Object.assign(component, {
      archiveBoards: [
        { id: 'board-1', name: 'First Board', items: [{ entityType: 'garment', entityId: 'tee-1', position: 0 }] },
        { id: 'board-2', name: 'Second Board', items: [{ entityType: 'garment', entityId: 'trousers-1', position: 0 }] }
      ],
      archiveNavigationHistory: [], archiveSessionSnapshot: null
    });

    (component as any).openPersonalCarousel('boards');
    component.navigateCarousel(1);
    (component as any).finishCarouselSelection(component.carouselItems[1], 'boards');

    expect(component.activeCarouselType).toBeNull();
    expect(component.archiveView).toBe('board');
    expect(component.activeArchiveBoardId).toBe('board-2');
    expect(component.interactionMode).toBe('board-contents');
    expect(component.archiveSwipeEntries.map(entry => entry.name)).toEqual(['Wide Trousers']);

    spyOn<any>(component, 'refreshCurrentItemAfterArchiveChange').and.stub();
    component.goBack();
    expect(component.activeCarouselType).toBe('boards');
    expect(component.carouselIndex).toBe(1);
    expect(component.activeCarouselItemId).toBe('board-2');
  });
});
