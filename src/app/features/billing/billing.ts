import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ProposalService } from '../../core/services/proposal.service';

@Component({
  selector: 'app-billing',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './billing.html',
  styleUrls: ['./billing.scss']
})
export class Billing {
  currentStep: 1 | 2 = 1;

  fullName = '';
  email = '';
  phone = '';
  company = '';
  industry = '';
  estimatedBudget: number | null = null;
  mainChallenge = '';

  requestNumber = 'SAI-' + Date.now().toString().slice(-8);
  requestDate = new Date().toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' });

  constructor(public proposalService: ProposalService) {}

  get orderItems() {
    return this.proposalService.proposalItems();
  }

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

  isFormValid(): boolean {
    return !!(
      this.fullName?.trim() &&
      this.email?.trim() &&
      this.phone?.trim() &&
      this.company?.trim() &&
      this.industry &&
      this.mainChallenge?.trim()
    );
  }

  isStep1(): boolean {
    return this.currentStep === 1;
  }

  isStep2(): boolean {
    return this.currentStep === 2;
  }

  submitRequest() {
    if (this.isFormValid()) {
      this.currentStep = 2;
    }
  }
}
