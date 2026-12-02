import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { SavedLook } from '../../global/models/try-on/saved-look.model';
import { WardrobeItem } from '../../global/models/wardrobe-item.model';
import { SavedLooksService } from '../../global/services/try-on/saved-looks.service';
import { WardrobeService } from '../../global/services/wardrobe.service';

type ArchiveView = 'discover' | 'archive' | 'mirror';

@Component({
  selector: 'app-home',
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss']
})
export class HomeComponent implements OnInit, OnDestroy {
  activeView: ArchiveView = 'discover';
  activeFilter = 'All pieces';
  searchTerm = '';
  toastMessage = '';
  savedLooks: SavedLook[] = [];
  popupUrl = '';
  wardrobeItems: WardrobeItem[] = [];
  private routeSubscription?: Subscription;
  private toastTimer?: ReturnType<typeof setTimeout>;
  private readonly onStorage = (event: StorageEvent): void => {
    if (event.key === this.savedLooksService.storageKey) {
      this.refreshSavedLooks();
    }
  };

  readonly filters = ['All pieces', 'Clothing', 'Shoes', 'Bags', 'Accessories'];

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private savedLooksService: SavedLooksService,
    private wardrobeService: WardrobeService
  ) {}

  ngOnInit(): void {
    this.routeSubscription = this.route.queryParamMap.subscribe(params => {
      const requestedView = params.get('view');
      this.activeView = requestedView === 'archive' || requestedView === 'mirror'
        ? requestedView
        : 'discover';
    });
    try {
      this.wardrobeItems = this.wardrobeService.getItems();
    } catch (error) {
      this.wardrobeItems = this.wardrobeService.getDefaultItems();
      this.notify(`Archive items are unavailable: ${error instanceof Error ? error.message : 'unknown error'}`);
    }
    this.refreshSavedLooks();
    window.addEventListener('storage', this.onStorage);
  }

  ngOnDestroy(): void {
    this.routeSubscription?.unsubscribe();
    window.removeEventListener('storage', this.onStorage);
    if (this.toastTimer) {
      clearTimeout(this.toastTimer);
    }
  }

  get visibleItems(): WardrobeItem[] {
    const query = this.searchTerm.trim().toLowerCase();
    return this.wardrobeItems.filter(item => {
      const isInView = this.activeView !== 'archive' || item.saved;
      const matchesFilter = this.activeFilter === 'All pieces' || item.category === this.activeFilter;
      const matchesSearch = !query ||
        `${item.name} ${item.designer} ${item.category} ${item.color}`.toLowerCase().includes(query);
      return isInView && matchesFilter && matchesSearch;
    });
  }

  get savedCount(): number {
    return this.wardrobeItems.filter(item => item.saved).length;
  }

  selectView(view: ArchiveView): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { view },
      queryParamsHandling: 'merge',
      replaceUrl: true
    });
  }

  setSearch(event: Event): void {
    this.searchTerm = (event.target as HTMLInputElement).value;
  }

  toggleSaved(item: WardrobeItem): void {
    const wasSaved = item.saved;
    item.saved = !item.saved;
    try {
      this.wardrobeService.saveItems(this.wardrobeItems);
      this.notify(item.saved ? 'Saved to your archive.' : 'Removed from your archive.');
    } catch (error) {
      item.saved = wasSaved;
      this.notify(`Could not update your archive: ${error instanceof Error ? error.message : 'unknown error'}`);
    }
  }

  addPiece(): void {
    const nextId = Math.max(0, ...this.wardrobeItems.map(item => item.id)) + 1;
    const alreadyAdded = this.wardrobeItems.some(item => item.name === 'Newly discovered piece');
    if (!alreadyAdded) {
      const newPiece: WardrobeItem = {
        id: nextId,
        name: 'Newly discovered piece',
        designer: 'Your archive',
        category: 'Clothing',
        color: 'Ready to style',
        price: '—',
        image: 'https://images.unsplash.com/photo-1485230895905-ec40ba36b9bc?auto=format&fit=crop&w=800&q=85',
        saved: true
      };
      this.wardrobeItems.unshift(newPiece);
      this.activeFilter = 'All pieces';
      try {
        this.wardrobeService.saveItems(this.wardrobeItems);
      } catch (error) {
        this.wardrobeItems.shift();
        this.notify(`Could not update your archive: ${error instanceof Error ? error.message : 'unknown error'}`);
        return;
      }
    }
    this.notify('A new piece is in your archive.');
  }

  sendToMirror(item: WardrobeItem): void {
    const url = new URL('/mirror', window.location.origin);
    url.searchParams.set('id', String(item.id));
    url.searchParams.set('name', item.name);
    url.searchParams.set('category', item.category);
    url.searchParams.set('color', item.color);
    url.searchParams.set('image', item.image);
    this.popupUrl = url.toString();
    const popup = window.open(this.popupUrl, '_blank', 'popup=yes,width=1280,height=900,resizable=yes,scrollbars=yes');

    if (!popup) {
      this.notify('The pop-up was blocked. Allow pop-ups to continue.');
      return;
    }

    popup.opener = null;
    popup.focus();
    this.popupUrl = '';
  }

  dismissPopupFallback(): void {
    this.popupUrl = '';
  }

  removeSavedLook(look: SavedLook): void {
    try {
      this.savedLooksService.removeLook(look.key);
      this.refreshSavedLooks();
      this.notify('Look removed from your archive.');
    } catch (error) {
      this.notify(`Could not remove this look: ${error instanceof Error ? error.message : 'unknown error'}`);
    }
  }

  private refreshSavedLooks(): void {
    try {
      this.savedLooks = this.savedLooksService.getSavedLooks();
    } catch (error) {
      this.notify(`Saved looks are unavailable: ${error instanceof Error ? error.message : 'unknown error'}`);
    }
  }

  private notify(message: string): void {
    this.toastMessage = message;
    if (this.toastTimer) {
      clearTimeout(this.toastTimer);
    }
    this.toastTimer = setTimeout(() => {
      this.toastMessage = '';
    }, 3200);
  }
}
