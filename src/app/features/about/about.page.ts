import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Meta, Title } from '@angular/platform-browser';
import { IonButtons, IonMenuButton, IonToggle, IonBadge, IonItem,IonText, IonIcon, IonFooter, IonList, IonLabel, IonCardHeader, IonContent, IonHeader, IonTitle, IonToolbar, IonCard, IonCardContent, IonCardTitle, IonCardSubtitle } from '@ionic/angular/standalone';

@Component({
  selector: 'app-about',
  templateUrl: './about.page.html',
  styleUrls: ['./about.page.scss'],
  standalone: true,
  imports: [IonButtons, IonMenuButton, IonToggle, IonBadge, IonItem, IonText, IonFooter, IonList, IonIcon, IonCardHeader, IonLabel, IonContent, IonHeader, IonTitle, IonToolbar, CommonModule, IonCard, IonCardContent, IonCardTitle, IonCardSubtitle, FormsModule]
})
export class AboutPage implements OnInit {
  private title = inject(Title);
  private meta = inject(Meta);

  readonly currentYear = new Date().getFullYear();

  // Signals
  objectivesToggledOn = signal(false);

  ngOnInit() {
    this.title.setTitle('About HistoVis — Histological Image Visualization & Analysis');
    this.meta.updateTag({
      name: 'description',
      content:
        'About HistoVis: an open extensible web platform authored by Ashuin Sharma (TFIA - Universidad de Costa Rica) for high-resolution histological and immunohistochemical slide visualization and AI analysis.',
    });
    this.meta.updateTag({ name: 'robots', content: 'index, follow' });
  }
}
