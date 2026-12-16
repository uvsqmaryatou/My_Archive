import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { SocketsService } from './global/services/sockets/sockets.service';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss']
})
export class AppComponent implements OnInit {
  title = 'frontend';

  constructor(private router: Router, private sockets: SocketsService) {}

  ngOnInit(): void {
    this.sockets.subscribe('mirror:state', (state: any) => {
      if (state?.launch && !this.router.url.startsWith('/mirror')) {
        void this.router.navigate(['/mirror'], { queryParams: { autostart: '1' } });
      }
    });
    this.sockets.subscribe('mirror:command', (command: any) => {
      if (command?.action === 'open-entity' && ['piece', 'outfit', 'board'].includes(command.entityType) && typeof command.entityId === 'string' && !this.router.url.startsWith('/mirror')) {
        void this.router.navigate(['/mirror'], { queryParams: { openType: command.entityType, openId: command.entityId, openRequestId: command.requestId || null, autostart: '1' } });
      } else if (typeof command?.text === 'string' && command.wakeWordConfirmed === true && !this.router.url.startsWith('/mirror')) {
        const startsCamera = /(?:start|turn on|enable|activate|camera on|demarre|active|allume|lance)/i.test(command.text);
        void this.router.navigate(['/mirror'], { queryParams: { voice: command.text, voiceConfirmed: '1', ...(startsCamera ? { autostart: '1' } : {}) } });
      }
    });
    const joinMirror = () => this.sockets.publish('mirror:join', { role: 'desktop', userId: localStorage.getItem('the-archive-user-id') || 'default' });
    this.sockets.subscribe('connect', joinMirror);
    joinMirror();
  }

  get isMirrorRoute(): boolean {
    return this.router.url.startsWith('/mirror');
  }
}
