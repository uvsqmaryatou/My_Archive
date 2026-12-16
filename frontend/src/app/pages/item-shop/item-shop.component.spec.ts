import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ItemShopComponent } from './item-shop.component';
import { HttpClientTestingModule } from '@angular/common/http/testing';

describe('ItemShopComponent', () => {
  let component: ItemShopComponent;
  let fixture: ComponentFixture<ItemShopComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      declarations: [ ItemShopComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ItemShopComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
