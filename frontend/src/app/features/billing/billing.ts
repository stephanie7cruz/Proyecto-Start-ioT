import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { AuthService } from '../../core/auth/auth';
import { CommonModule } from '@angular/common';
import { FormControl, FormsModule } from '@angular/forms';
import { AutorizaDatos } from '../../shared/autoriza-datos';
import { RouterLink } from '@angular/router';
import { CopPipe, UiButton, UiField, UiIcon, UiInput } from '../../shared/ui';
import { ProposalService, ProposalItem, getCategoryIcon } from '../../core/services/proposal.service';
import { CrmService, CrmLeadPayload } from '../../core/services/crm.service';

@Component({
  selector: 'app-billing',
  standalone: true,
  imports: [AutorizaDatos, CommonModule, FormsModule, RouterLink, CopPipe, UiButton, UiField, UiIcon, UiInput],
  templateUrl: './billing.html',
  styleUrls: ['./billing.scss']
})
export class Billing {
  readonly countries = [
    { name: 'Colombia', dialCode: '+57' },
    { name: 'México', dialCode: '+52' },
    { name: 'Perú', dialCode: '+51' },
    { name: 'Chile', dialCode: '+56' },
    { name: 'Argentina', dialCode: '+54' },
    { name: 'Ecuador', dialCode: '+593' },
    { name: 'Panamá', dialCode: '+507' },
    { name: 'España', dialCode: '+34' },
    { name: 'Estados Unidos', dialCode: '+1' },
    { name: 'Otro', dialCode: '' }
  ];

  currentStep: 1 | 2 = 1;

  fullName = '';
  email = '';
  phoneLocal = '';
  country = 'Colombia';
  company = '';
  city = '';
  industry = '';
  mainChallenge = '';
  /** Autorización expresa de datos (Ley 1581); el backend rechaza el lead sin ella. */
  readonly acepta = new FormControl(false, { nonNullable: true });

  /** Código del lead que devuelve el backend (LEAD-…), el mismo que ve el equipo en el CRM. */
  requestNumber = '';
  requestDate = new Date().toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' });

  submitting = false;
  toastMessage: string | null = null;
  toastType: 'success' | 'error' | null = null;

  confirmedItems: ProposalItem[] = [];
  confirmedTotal = 0;

  constructor(
    public proposalService: ProposalService,
    private crmService: CrmService,
    private cdr: ChangeDetectorRef
  ) {
    // Con sesión iniciada, los datos de contacto ya los tenemos.
    const auth = inject(AuthService);
    if (auth.activa()) {
      this.fullName = auth.nombre();
      this.email = auth.correo();
      this.phoneLocal = auth.telefono();
    }
  }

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

  get mensualidad(): number {
    return this.proposalService.mensualidad();
  }

  get taxes(): number {
    return this.proposalService.taxes();
  }

  get total(): number {
    return this.proposalService.total();
  }

  get dialCode(): string {
    return this.countries.find(c => c.name === this.country)?.dialCode || '';
  }

  isFormValid(): boolean {
    return !!(
      this.fullName?.trim() &&
      this.email?.trim() &&
      this.phoneLocal?.trim() &&
      this.company?.trim() &&
      this.industry &&
      this.mainChallenge?.trim() &&
      this.acepta.value
    );
  }

  isStep1(): boolean {
    return this.currentStep === 1;
  }

  isStep2(): boolean {
    return this.currentStep === 2;
  }

  submitRequest(): void {
    if (!this.isFormValid() || this.submitting) return;

    this.submitting = true;
    this.toastMessage = null;
    this.toastType = null;

    const productos = this.orderItems.map(item => ({
      nombre: item.name,
      cantidad: item.quantity,
      precioUnitario: item.price,
      subtotal: item.price * item.quantity,
      categoria: item.category,
      idCatalogo: item.idCatalogo
    }));

    const telefono = `${this.dialCode} ${this.phoneLocal.trim()}`.trim();

    const payload: CrmLeadPayload = {
      empresa: this.company.trim(),
      contacto: this.fullName.trim(),
      email: this.email.trim(),
      telefono: telefono || undefined,
      industria: this.industry || undefined,
      presupuestoEstimado: this.total,
      solicitud: this.mainChallenge.trim() || undefined,
      origenLead: 'landing_saas',
      aceptaDatos: true,
      direccion: undefined,
      pais: this.country,
      ciudad: this.city.trim() || undefined,
      estimacion: null,
      objetivos: [],
      yaContratoAntes: undefined,
      proyectoRelacionado: undefined,
      userId: undefined,
      productos,
      resumenCotizacion: {
        subtotal: this.subtotal,
        costoImplementacion: this.setupFee,
        iva: this.taxes,
        total: this.total
      }
    };

    this.crmService.createLead(payload).subscribe({
      next: (response) => {
        this.submitting = false;
        if (response.success) {
          this.toastType = 'success';
          this.toastMessage = 'Solicitud enviada exitosamente. Un arquitecto te contactará pronto.';
          this.requestNumber = response.id ?? '';
          this.confirmedItems = this.orderItems;
          this.confirmedTotal = this.total;
          this.currentStep = 2;
          this.proposalService.clear();
        } else {
          this.toastType = 'error';
          this.toastMessage = response.message || response.error || 'No se pudo enviar la solicitud.';
        }
        // Blindaje zoneless: el proyecto usa provideZonelessChangeDetection(),
        // así que un cambio de estado dentro de un .subscribe() de HTTP no
        // siempre repinta la vista sola (mismo bug encontrado en products.ts).
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.submitting = false;
        this.toastType = 'error';
        this.toastMessage = err.error || err.message || 'Error de conexión. Intenta nuevamente.';
        this.cdr.markForCheck();
      }
    });
  }

  getItemIcon(category?: string): string {
    return getCategoryIcon(category);
  }

  /** Ícono Material por categoría (las categorías llegan con nombre legible desde la propuesta). */
  icono(category?: string): string {
    const c = (category ?? '').toLowerCase();
    if (c.includes('integral')) return 'smart_toy';
    if (c.includes('gesti')) return 'account_tree';
    if (c.includes('finanz') || c.includes('cotiz')) return 'request_quote';
    if (c.includes('ia') || c.includes('autom')) return 'memory';
    return 'apps';
  }

  closeToast(): void {
    this.toastMessage = null;
    this.toastType = null;
  }
}
