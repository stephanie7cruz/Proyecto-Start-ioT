import { Component, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { CarModalComponent } from '../../components/modals/car-modal/car-modal';
import { ThemeService } from '../../../../core/services/theme.service';
import { ProposalService, getCategoryIcon } from '../../../core/services/proposal.service';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, RouterLink, CarModalComponent],
  templateUrl: './header.html',
  styleUrls: ['./header.scss']
})
export class HeaderComponent {
  menuOpen = false;
  proposalOpen = false;
  showModal = false;

  constructor(
    public themeService: ThemeService,
    public proposalService: ProposalService
  ) {}

  get proposalCount(): number {
    return this.proposalService.itemCount();
  }

  get total(): number {
    return this.proposalService.total();
  }

  toggleTheme() {
    this.themeService.toggleTheme();
  }

  toggleProposalPreview(event: MouseEvent) {
    event.stopPropagation();
    this.proposalOpen = !this.proposalOpen;
  }

  openProposalModal(event: MouseEvent) {
    event.stopPropagation();
    this.showModal = true;
    this.proposalOpen = false;
  }

  closeProposalModal() {
    this.showModal = false;
  }

  removeItem(item: { name: string }) {
    this.proposalService.removeByName(item.name);
  }

  getItemIcon(category?: string): string {
    return getCategoryIcon(category);
  }

  @HostListener('document:click')
  closeOnOutsideClick() {
    if (this.proposalOpen) {
      this.proposalOpen = false;
    }
  }

  toggleMenu() {
    this.menuOpen = !this.menuOpen;
  }

  closeMenu() {
    this.menuOpen = false;
  }
}
