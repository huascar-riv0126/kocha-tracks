import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { BrandComponent } from '../../shared/brand/brand';
import { LanguageToggle } from '../../shared/language-toggle/language-toggle';
import { TranslocoPipe } from '@jsverse/transloco';
import { currentUser, UserService } from '../../user/user-service';

@Component({
  imports: [
    RouterLink,
    RouterLinkActive,
    BrandComponent,
    LanguageToggle,
    TranslocoPipe
  ],
  selector: 'app-navbar',
  templateUrl: './navbar.html',
  styleUrl: './navbar.css',
})
export class Navbar {
  readonly user = currentUser;
  avatarImageFailed = false;

  constructor(private userService: UserService) {}

  logout(): void {
    this.userService.logout();
  }

  getUserInitials(): string {
    const username = this.user()?.username?.trim() ?? '';
    if (!username) return '?';
    const parts = username.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return username[0].toUpperCase();
  }

  onAvatarImageError(): void {
    this.avatarImageFailed = true;
  }

  onAvatarImageLoad(): void {
    this.avatarImageFailed = false;
  }
}