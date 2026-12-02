import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { TryOnComponent } from './try-on.component';

const routes: Routes = [
  { path: '', component: TryOnComponent }
];

@NgModule({
  declarations: [TryOnComponent],
  imports: [CommonModule, RouterModule.forChild(routes)]
})
export class TryOnModule {}
