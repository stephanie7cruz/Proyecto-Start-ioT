/**
 * Fotos de Wikimedia Commons (licencias libres con uso comercial). La licencia exige dar crédito al autor:
 * el lienzo y las tarjetas muestran `credito()`. Generado el 22 nov 2026 desde la API de Commons.
 */
export interface Foto { src: string; autor: string; licencia: string; pagina: string }

export const FOTOS = {
  carro: { src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/cd/Mazda_CX-30_Washington_DC_Metro_Area%2C_USA.jpg/1280px-Mazda_CX-30_Washington_DC_Metro_Area%2C_USA.jpg', autor: 'OWS Photography', licencia: 'CC BY 4.0', pagina: 'https://commons.wikimedia.org/wiki/File:Mazda_CX-30_Washington_DC_Metro_Area,_USA.jpg' },
  onix: { src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2c/Chevrolet_Onix_006.jpg/1280px-Chevrolet_Onix_006.jpg', autor: 'Jengtingchen', licencia: 'CC BY-SA 4.0', pagina: 'https://commons.wikimedia.org/wiki/File:Chevrolet_Onix_006.jpg' },
  duster: { src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/94/2024_Renault_Duster_1.3_TCe_Turbo_Iconic.jpg/1280px-2024_Renault_Duster_1.3_TCe_Turbo_Iconic.jpg', autor: 'Just a Man', licencia: 'CC BY 4.0', pagina: 'https://commons.wikimedia.org/wiki/File:2024_Renault_Duster_1.3_TCe_Turbo_Iconic.jpg' },
  picanto: { src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/db/2024_Kia_Picanto_%28JA%29_Rutesheimer_Autoschau_2025_DSC_9198.jpg/1280px-2024_Kia_Picanto_%28JA%29_Rutesheimer_Autoschau_2025_DSC_9198.jpg', autor: 'Alexander Migl', licencia: 'CC BY-SA 4.0', pagina: 'https://commons.wikimedia.org/wiki/File:2024_Kia_Picanto_(JA)_Rutesheimer_Autoschau_2025_DSC_9198.jpg' },
  corolla: { src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0b/Toyota_Corolla_Cross_Hybrid_1X7A1861.jpg/1280px-Toyota_Corolla_Cross_Hybrid_1X7A1861.jpg', autor: 'Alexander-93', licencia: 'CC BY-SA 4.0', pagina: 'https://commons.wikimedia.org/wiki/File:Toyota_Corolla_Cross_Hybrid_1X7A1861.jpg' },
  nmax: { src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7c/Yamaha_NMAX_2025.jpg/1280px-Yamaha_NMAX_2025.jpg', autor: 'AVMOTO', licencia: 'CC BY-SA 4.0', pagina: 'https://commons.wikimedia.org/wiki/File:Yamaha_NMAX_2025.jpg' },
  pulsar: { src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9d/Bj_Pulsar_NS_200.jpg/1280px-Bj_Pulsar_NS_200.jpg', autor: 'EEIM', licencia: 'CC BY-SA 4.0', pagina: 'https://commons.wikimedia.org/wiki/File:Bj_Pulsar_NS_200.jpg' },
  nhr: { src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/57/Chevy_NHR_%2853583846197%29.jpg/1280px-Chevy_NHR_%2853583846197%29.jpg', autor: 'Jason Lawrence from New York', licencia: 'CC BY 2.0', pagina: 'https://commons.wikimedia.org/wiki/File:Chevy_NHR_(53583846197).jpg' },
  apartamento: { src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/59/El_Poblado_neighborhood.jpg/1280px-El_Poblado_neighborhood.jpg', autor: 'Wikivoyage', licencia: 'Public domain', pagina: 'https://commons.wikimedia.org/wiki/File:El_Poblado_neighborhood.jpg' },
  finca: { src: 'https://upload.wikimedia.org/wikipedia/commons/9/96/CO_El_Ocaso_%28finca_cafetera%29_%2847%29_%2817248476375%29.jpg', autor: 'Diego Tirira from Quito, Ecuador', licencia: 'CC BY-SA 2.0', pagina: 'https://commons.wikimedia.org/wiki/File:CO_El_Ocaso_(finca_cafetera)_(47)_(17248476375).jpg' },
  carga: { src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d7/Mula_en_Colombia.jpg/1280px-Mula_en_Colombia.jpg', autor: 'Xemenendura', licencia: 'CC BY-SA 4.0', pagina: 'https://commons.wikimedia.org/wiki/File:Mula_en_Colombia.jpg' },
  flotas: { src: 'https://upload.wikimedia.org/wikipedia/commons/9/95/Troncales_de_colombia_transporte_de_crudo_e_hidrocarburos.jpg', autor: 'Troncales de Colombia', licencia: 'CC BY-SA 3.0', pagina: 'https://commons.wikimedia.org/wiki/File:Troncales_de_colombia_transporte_de_crudo_e_hidrocarburos.jpg' },
  mascotas: { src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/bf/HK_Peak_Galleria_%E5%B1%B1%E9%A0%82%E5%BB%A3%E5%A0%B4_Sunday_dog_walking_01.JPG/1280px-HK_Peak_Galleria_%E5%B1%B1%E9%A0%82%E5%BB%A3%E5%A0%B4_Sunday_dog_walking_01.JPG', autor: 'Snowacinesy', licencia: 'CC BY-SA 3.0', pagina: 'https://commons.wikimedia.org/wiki/File:HK_Peak_Galleria_%E5%B1%B1%E9%A0%82%E5%BB%A3%E5%A0%B4_Sunday_dog_walking_01.JPG' },
  inseguro: { src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/32/Bogot%C3%A1_calle_28_carrera_19_B_Servicio_El%C3%A9ctrico_Automotriz.JPG/1280px-Bogot%C3%A1_calle_28_carrera_19_B_Servicio_El%C3%A9ctrico_Automotriz.JPG', autor: 'Felipe Restrepo Acosta', licencia: 'CC BY-SA 4.0', pagina: 'https://commons.wikimedia.org/wiki/File:Bogot%C3%A1_calle_28_carrera_19_B_Servicio_El%C3%A9ctrico_Automotriz.JPG' },
  seguro: { src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/98/Colombia-Guatape-Fachadas_01.jpg/1280px-Colombia-Guatape-Fachadas_01.jpg', autor: 'Javier Perez Montes', licencia: 'CC BY-SA 4.0', pagina: 'https://commons.wikimedia.org/wiki/File:Colombia-Guatape-Fachadas_01.jpg' },
  personas: { src: 'https://upload.wikimedia.org/wikipedia/commons/a/a8/Woman_texting_while_eating_while_using_laptop.jpg', autor: 'Jason', licencia: 'CC BY 2.0', pagina: 'https://commons.wikimedia.org/wiki/File:Woman_texting_while_eating_while_using_laptop.jpg' },
  // Unsplash (licencia Unsplash: uso comercial sin crédito obligatorio), escenas con personas y orientadas al servicio.
  u_inseguro: { src: 'https://images.unsplash.com/photo-1751152110851-ec8c5b94132f?w=1600&h=900&fit=crop&q=75', autor: 'Unsplash', licencia: 'Unsplash', pagina: 'https://unsplash.com/photos/1751152110851-ec8c5b94132f' },
  u_hogar: { src: 'https://images.unsplash.com/photo-1620148639493-5a7cc139813d?w=1600&h=900&fit=crop&q=75', autor: 'Unsplash', licencia: 'Unsplash', pagina: 'https://unsplash.com/photos/1620148639493-5a7cc139813d' },
  u_logistica: { src: 'https://images.unsplash.com/photo-1652565501262-26d0ee9f4ee1?w=1600&h=900&fit=crop&q=75', autor: 'Unsplash', licencia: 'Unsplash', pagina: 'https://unsplash.com/photos/1652565501262-26d0ee9f4ee1' },
  u_ruta: { src: 'https://images.unsplash.com/photo-1697545806123-713146e305ff?w=1600&h=900&fit=crop&q=75', autor: 'Unsplash', licencia: 'Unsplash', pagina: 'https://unsplash.com/photos/1697545806123-713146e305ff' },
  u_familia: { src: 'https://images.unsplash.com/photo-1756142007155-c8b4eb0c3808?w=1600&h=900&fit=crop&q=75', autor: 'Unsplash', licencia: 'Unsplash', pagina: 'https://unsplash.com/photos/1756142007155-c8b4eb0c3808' },
  u_domiciliario: { src: 'https://images.unsplash.com/photo-1707817812089-586ca2bfe711?w=1600&h=900&fit=crop&q=75', autor: 'Unsplash', licencia: 'Unsplash', pagina: 'https://unsplash.com/photos/1707817812089-586ca2bfe711' },
  u_reparto: { src: 'https://images.unsplash.com/photo-1694444056854-6d6232248090?w=1600&h=900&fit=crop&q=75', autor: 'Unsplash', licencia: 'Unsplash', pagina: 'https://unsplash.com/photos/1694444056854-6d6232248090' },
  u_tractos: { src: 'https://images.unsplash.com/photo-1668597388138-9d1dae099182?w=1600&h=900&fit=crop&q=75', autor: 'Unsplash', licencia: 'Unsplash', pagina: 'https://unsplash.com/photos/1668597388138-9d1dae099182' },
  u_flota: { src: 'https://images.unsplash.com/photo-1565793298595-6a879b1d9492?w=1600&h=900&fit=crop&q=75', autor: 'Unsplash', licencia: 'Unsplash', pagina: 'https://unsplash.com/photos/1565793298595-6a879b1d9492' },
  u_vendedoras: { src: 'https://images.unsplash.com/photo-1774978612809-b11695740f7a?w=1600&h=900&fit=crop&q=75', autor: 'Unsplash', licencia: 'Unsplash', pagina: 'https://unsplash.com/photos/1774978612809-b11695740f7a' },
  u_perro: { src: 'https://images.unsplash.com/photo-1673963063842-f558b0a919c2?w=1600&h=900&fit=crop&q=75', autor: 'Unsplash', licencia: 'Unsplash', pagina: 'https://unsplash.com/photos/1673963063842-f558b0a919c2' },
  u_finca: { src: 'https://images.unsplash.com/photo-1666990990278-9f0d60499569?w=1600&h=900&fit=crop&q=75', autor: 'Unsplash', licencia: 'Unsplash', pagina: 'https://unsplash.com/photos/1666990990278-9f0d60499569' },
  u_casa: { src: 'https://images.unsplash.com/photo-1772160075215-9ea64d30acb3?w=1600&h=900&fit=crop&q=75', autor: 'Unsplash', licencia: 'Unsplash', pagina: 'https://unsplash.com/photos/1772160075215-9ea64d30acb3' },
} satisfies Record<string, Foto>;

export type FotoId = keyof typeof FOTOS;

/** «Foto: Autor · CC BY-SA 4.0» (dominio público no pide autor). */
export const credito = (f: Foto) =>
  f.licencia === 'Unsplash' ? '' : /public domain|cc0/i.test(f.licencia) ? 'Foto: ' + f.licencia : 'Foto: ' + f.autor + ' · ' + f.licencia;
