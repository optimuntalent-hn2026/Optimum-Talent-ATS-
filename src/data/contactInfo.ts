export interface SocialChannelLink {
  id: 'linkedin' | 'whatsapp' | 'facebook' | 'instagram';
  label: string;
  handle: string;
  url: string;
  accentBg: string;
}

export const CORPORATE_CONTACT = {
  heading: 'CONTÁCTENOS HOY MISMO.',
  description:
    'Nuestro equipo estará encantado de asesorarle y ofrecerle soluciones adaptadas a las necesidades de su empresa.',
  findUsTitle: '¿Dónde Nos Puede Encontrar?',
  followUsTitle: 'Síguenos en Redes Sociales',
  location: 'San Pedro Sula, Cortés',
  email: 'optimuntalent@gmail.com',
  phones: [
    { display: '+504 8790-1466', href: 'tel:+50487901466' },
    { display: '+504 9572-5840', href: 'tel:+50495725840' },
  ],
  presentationPdfUrl:
    '/assets/aistudio/Optimun_Talent_Presentaci_n_Servicios_profesionales_2026-14_14bcea71.pdf',
  socialLinks: [
    {
      id: 'linkedin',
      label: 'LinkedIn',
      handle: '/company/optimun-talent',
      url: 'https://www.linkedin.com/company/optimun-talent/',
      accentBg: 'bg-[#0A66C2]',
    },
    {
      id: 'whatsapp',
      label: 'WhatsApp',
      handle: '+504 8790-1466',
      url: 'https://wa.me/50487901466',
      accentBg: 'bg-[#16A34A]',
    },
    {
      id: 'facebook',
      label: 'Facebook',
      handle: 'Optimum Talent HN',
      url: 'https://www.facebook.com/share/1CQZuhZgH4/',
      accentBg: 'bg-[#1877F2]',
    },
    {
      id: 'instagram',
      label: 'Instagram',
      handle: '@optimuntalenthn',
      url: 'https://www.instagram.com/optimuntalenthn?igsh=MTFuMHR0bTRvZ2U1bQ==',
      accentBg: 'bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF]',
    },
  ] as SocialChannelLink[],
};
