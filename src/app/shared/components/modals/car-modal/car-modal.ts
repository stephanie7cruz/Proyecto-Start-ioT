import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ProposalService, type ProposalItem, getCategoryIcon } from '../../../../core/services/proposal.service';

@Component({
  selector: 'app-car-modal',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './car-modal.html',
  styleUrls: ['./car-modal.scss']
})
export class CarModalComponent {
  @Input() items: ProposalItem[] = [];
  @Output() close = new EventEmitter<void>();
  @Output() removeItemEvent = new EventEmitter<ProposalItem>();

  constructor(public proposalService: ProposalService) {}

  get subtotal(): number {
    return this.proposalService.subtotal();
  }

  get hasSetupFee(): boolean {
    return this.proposalService.hasSetupFee();
  }

  get setupFee(): number {
    return this.proposalService.setupFee();
  }

  get taxes(): number {
    return this.proposalService.taxes();
  }

  get total(): number {
    return this.proposalService.total();
  }

  closeModal() {
    this.close.emit();
  }

  increment(item: ProposalItem) {
    this.proposalService.increment(item);
  }

  decrement(item: ProposalItem) {
    this.proposalService.decrement(item);
  }

  removeItem(item: ProposalItem) {
    this.removeItemEvent.emit(item);
  }

  getItemIcon(category?: string): string {
    return getCategoryIcon(category);
  }
}
