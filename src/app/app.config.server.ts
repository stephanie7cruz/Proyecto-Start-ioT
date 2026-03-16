import { mergeApplicationConfig, ApplicationConfig } from '@angular/core';
import { provideServerRendering, withRoutes } from '@angular/ssr';
import { baseConfig } from './app.config';
import { serverRoutes } from './app.routes.server';

/** Configuración para el servidor: base + SSR (sin provideClientHydration para evitar serialización duplicada) */
const serverConfig: ApplicationConfig = {
  providers: [
    provideServerRendering(withRoutes(serverRoutes))
  ]
};

export const config = mergeApplicationConfig(baseConfig, serverConfig);
