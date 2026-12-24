import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { Header } from './core/layout/header/header';
import { NotificationArea } from './core/layout/notification/notification-area';

@Component({
  imports: [RouterOutlet, Header, NotificationArea],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {}
