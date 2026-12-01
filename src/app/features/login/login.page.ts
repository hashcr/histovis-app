import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { Meta, Title } from '@angular/platform-browser';
import {
  IonContent, IonInput, IonButton, IonSpinner, IonInputPasswordToggle,
  IonCard, IonCardHeader, IonCardTitle, IonCardContent,
  IonNote, IonImg, IonText, IonIcon
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { alertCircleOutline } from 'ionicons/icons';
import { LoginFormService } from './login.form.service';
import { LoginFormValueService } from './login.form.value.service';
import { LoginRequest } from './login.service.types';
import { LoginService } from './login.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  standalone: true,
  imports: [
    IonContent, IonInput, IonButton, IonSpinner, IonInputPasswordToggle,
    IonCard, IonCardHeader, IonCardTitle, IonCardContent,
    IonNote, IonImg, IonText, IonIcon,
    CommonModule, ReactiveFormsModule
  ]
})
export class LoginPage implements OnInit {

  constructor() {
    addIcons({ alertCircleOutline });
  }

  // Services
  private loginFormService = inject(LoginFormService);
  private loginFormValueService = inject(LoginFormValueService);
  private loginService = inject(LoginService);
  private router = inject(Router);
  private title = inject(Title);
  private meta = inject(Meta);

  // Ui elements
  form = this.loginFormService.createForm();
  loading = signal(false);
  error = signal('');

  ngOnInit(): void {
    this.title.setTitle('Sign In — HistoVis');
    this.meta.updateTag({
      name: 'description',
      content: 'Sign in to HistoVis — Histological and Immunohistochemical Image Visualization Platform.',
    });
    this.meta.updateTag({ name: 'robots', content: 'index, follow' });
  }

  goToAbout(event: Event): void {
    event.preventDefault();
    this.router.navigateByUrl('/about');
  }

  async onSubmit() {
    const payload: LoginRequest = this.loginFormValueService.toModel(this.form);
    this.loading.set(true);
    this.error.set('');

    this.loginService.login(payload).subscribe({
      next: (res) => {
        this.loading.set(false);
        const destination = res.user.mustChangePassword ? '/profile' : '/home';
        this.router.navigateByUrl(destination, { replaceUrl: true });
      },
      error: (err) => {
        console.error('Login error:', err);
        this.error.set(err?.error?.message || err?.error?.error || 'Login failed');
        this.loading.set(false);
      }
    });
  }

}
