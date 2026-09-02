import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { HeaderComponent } from '../shared/header/header.component';
import { SidebarComponent } from '../shared/sidebar/sidebar.component';

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [SidebarComponent, HeaderComponent, RouterOutlet],
  template: `
    <div class="min-h-screen bg-background text-on-background">
      <app-sidebar />
      <div class="ml-[260px] flex min-h-screen flex-col">
        <app-header />
        <main class="mt-16 flex-1 overflow-y-auto bg-background p-8">
          <router-outlet />
        </main>
      </div>
    </div>
  `,
})
export class LayoutComponent {}
