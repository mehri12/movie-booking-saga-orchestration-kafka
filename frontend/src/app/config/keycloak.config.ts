
import Keycloak from 'keycloak-js';

export const keycloak = new Keycloak({
  url: 'http://auth.booking.local',
  realm: 'movie-booking',
  clientId: 'booking-frontend'
});
