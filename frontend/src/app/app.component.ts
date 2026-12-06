
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';

import { AuthService } from './services/auth.service';
import { BookingService } from './booking.service';

interface Show {
  id: string;
  title: string;
  subtitle: string;
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent implements OnInit {

  // --------------------------------------------------
  // AUTHENTIFICATION
  // --------------------------------------------------

  showProfileMenu = false;

  // --------------------------------------------------
  // FILMS / SÉANCES
  // --------------------------------------------------

  readonly shows: Show[] = [
    {
      id: 'SHOW_101',
      title: 'Salle 1',
      subtitle: 'Séance principale'
    },
    {
      id: 'SHOW_202',
      title: 'Salle 2',
      subtitle: 'Deuxième séance'
    },
    {
      id: 'SHOW_303',
      title: 'Salle 3',
      subtitle: 'Troisième séance'
    }
  ];

  showId = 'SHOW_101';

  // --------------------------------------------------
  // PLAN DE SALLE : 8 RANGÉES × 12 SIÈGES
  // --------------------------------------------------

  readonly rows = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
  readonly seatsPerRow = 12;

  // Simulation temporaire des sièges occupés.
  // Cette liste ne provient PAS encore du backend.
//  readonly occupiedSeats: string[] = [
//    'A3', 'A4', 'B7', 'B8',
//    'C2', 'C11', 'D5', 'E9',
//    'F3', 'G10', 'H6'
//  ];

    // Sièges déjà réservés, fournis par le backend.
  occupiedSeats: string[] = [];

  selectedSeats: string[] = [];

  // --------------------------------------------------
  // RÉSERVATION
  // --------------------------------------------------

  

  // Montant de test par siège.
  readonly seatPrice = 1000;

  isSubmitting = false;
  isPolling = false;

  reservationId = '';
  reservationStatus = '';
  reservationMessage = '';

  errorMessage = '';

  constructor(
    public authService: AuthService,
    private bookingService: BookingService
  ) {}

  ngOnInit(): void {
    this.loadReservedSeats();
  }


  async loadReservedSeats(): Promise<void> {
    if (!this.authService.isLoggedIn()) {
      this.occupiedSeats = [];
      return;
    }

    try {
      const seats = await firstValueFrom(
        this.bookingService.getReservedSeats(this.showId)
      );
      this.occupiedSeats = Array.isArray(seats) ? seats : [];
    } catch (error) {
      console.error('Impossible de charger les sièges réservés :', error);
    
    }
  }

  // --------------------------------------------------
  // UTILISATEUR / PROFIL
  // --------------------------------------------------

  getUsername(): string {
    return this.authService.getUsername() || 'Utilisateur';
  }

  getEmail(): string {
    return this.authService.getEmail();
  }

  getUserInitial(): string {
    return this.getUsername().charAt(0).toUpperCase() || 'U';
  }

  toggleProfileMenu(): void {
    this.showProfileMenu = !this.showProfileMenu;
  }

  login(): void {
    this.authService.login();
  }

  logout(): void {
    this.showProfileMenu = false;
    this.authService.logout();
  }

  // --------------------------------------------------
  // SIÈGES
  // --------------------------------------------------

  getSeatId(row: string, number: number): string {
    return `${row}${number}`;
  }

  isOccupied(seatId: string): boolean {
    return this.occupiedSeats.includes(seatId);
  }

  isSelected(seatId: string): boolean {
    return this.selectedSeats.includes(seatId);
  }

  toggleSeat(seatId: string): void {
    if (this.isOccupied(seatId) || this.isSubmitting) {
      return;
    }

    this.errorMessage = '';

    if (this.isSelected(seatId)) {
      this.selectedSeats = this.selectedSeats.filter(
        seat => seat !== seatId
      );
    } else {
      this.selectedSeats = [...this.selectedSeats, seatId];
    }
  }

  // --------------------------------------------------
  // CHANGEMENT DE SÉANCE
  // --------------------------------------------------

  onShowChange(): void {
    this.selectedSeats = [];
    this.reservationId = '';
    this.reservationStatus = '';
    this.reservationMessage = '';
    this.errorMessage = '';
    this.loadReservedSeats();
  }

  // --------------------------------------------------
  // RÉSUMÉ DE COMMANDE
  // --------------------------------------------------

  get selectedCount(): number {
    return this.selectedSeats.length;
  }

  get totalAmount(): number {
    return this.selectedCount * this.seatPrice;
  }

  // --------------------------------------------------
  // RÉSERVATION RÉELLE VIA SPRING BOOT
  // --------------------------------------------------

  async book(): Promise<void> {

    if (!this.authService.isLoggedIn()) {
      this.errorMessage = 'Veuillez vous connecter avant de réserver.';
      return;
    }

    if (!this.getUsername().trim()) {
      this.errorMessage = 'Veuillez saisir votre identifiant utilisateur.';
      return;
    }

    if (this.selectedSeats.length === 0) {
      this.errorMessage = 'Veuillez sélectionner au moins un siège.';
      return;
    }

    if (this.isSubmitting) {
      return;
    }

    this.errorMessage = '';
    this.reservationId = '';
    this.reservationStatus = '';
    this.reservationMessage = '';

    this.isSubmitting = true;

    const request = {
      userId: this.getUsername().trim(),
      showId: this.showId,
      seatIds: [...this.selectedSeats],
      amount: this.totalAmount
    };

    console.log('Réservation envoyée au backend :', request);

    try {
      
      

      // Véritable appel HTTP vers BookingService.
      const response = await firstValueFrom(
        this.bookingService.bookSeats(request)
      );

      console.log('Réponse Spring Boot :', response);

      this.reservationId = response.reservationId;
      this.reservationStatus = response.status;

      this.reservationMessage = this.getStatusMessage(response.status);

      if (this.reservationId && !this.isFinalStatus(response.status)) {
        await this.followStatus();
      }

      await this.loadReservedSeats();

      // Suivi du traitement réel de la Saga.
      if (this.reservationId && !this.isFinalStatus(response.status)) {
        await this.followStatus();
      }

    } catch (error: any) {
      console.error('Erreur de réservation :', error);

      this.errorMessage =
        error?.error?.message ||
        error?.error?.error ||
        'Impossible de créer la réservation. Vérifiez le backend et les données envoyées.';

    } finally {
      this.isSubmitting = false;
    }
  }

  // --------------------------------------------------
  // SUIVI DU STATUT DE RÉSERVATION
  // --------------------------------------------------

  async followStatus(): Promise<void> {

    if (!this.reservationId) {
      return;
    }

    this.isPolling = true;

    try {
      // 30 tentatives espacées de 2 secondes.
      for (let attempt = 0; attempt < 30; attempt++) {

        await new Promise(resolve => setTimeout(resolve, 2000));

        const response = await firstValueFrom(
          this.bookingService.getBooking(this.reservationId)
        );

        console.log('Statut de réservation :', response);

        this.reservationStatus = response.status;
        this.reservationMessage = this.getStatusMessage(response.status);

        if (this.isFinalStatus(response.status)) {
          break;
        }
      }

    } catch (error) {
      console.error('Erreur pendant le suivi :', error);

      this.reservationMessage =
        'La réservation a été créée, mais le suivi du statut a échoué.';

    } finally {
      this.isPolling = false;
    }
  }

  isFinalStatus(status: string): boolean {
    const finalStatuses = [
      'CONFIRMED',
      'FAILED',
      'CANCELLED',
      'REJECTED'
    ];

    return finalStatuses.includes(status?.toUpperCase());
  }

  getStatusMessage(status: string): string {

    switch (status?.toUpperCase()) {
      case 'PENDING':
        return 'Votre réservation est en cours de traitement.';

      case 'CONFIRMED':
        return 'Votre réservation a été confirmée par le système.';

      case 'FAILED':
        return 'La réservation a échoué.';

      case 'CANCELLED':
        return 'La réservation a été annulée.';

      case 'REJECTED':
        return 'La réservation a été refusée.';

      default:
        return 'Statut reçu du serveur : ' + status;
    }
  }

  getStatusClass(): string {
    switch (this.reservationStatus?.toUpperCase()) {
      case 'CONFIRMED':
        return 'status-success';

      case 'FAILED':
      case 'CANCELLED':
      case 'REJECTED':
        return 'status-error';

      default:
        return 'status-pending';
    }
  }

  // --------------------------------------------------
  // NOUVELLE RÉSERVATION
  // --------------------------------------------------

  resetBooking(): void {
    this.selectedSeats = [];
    this.reservationId = '';
    this.reservationStatus = '';
    this.reservationMessage = '';
    this.errorMessage = '';
  }
}
