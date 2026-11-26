import avatar from '../assets/images/avatar.jpg';
import hero from '../assets/images/hero.jpg';
import type { SiteConfig } from '../types';

const siteConfig: SiteConfig = {
    website: 'https://philyppe.github.io',
    avatar: {
        src: avatar,
        alt: 'Felipe López'
    },
    title: 'Felipe López',
    subtitle: 'E-portafolio · Bases de Datos 2',
    description: 'E-portafolio de Felipe López, estudiante de Ingeniería de Sistemas: SQL avanzado, PL/SQL, NoSQL y proyecto final de Bases de Datos 2.',
    image: {
        src: '/dante-preview.jpg',
        alt: 'E-portafolio de Felipe López'
    },
    headerNavLinks: [
        {
            text: 'Inicio',
            href: '/'
        },
        {
            text: 'Evidencias',
            href: '/evidencias'
        },
        {
            text: 'GitHub',
            href: 'https://github.com/Philyppe'
        }
    ],
    footerNavLinks: [
        {
            text: 'Acerca de mí',
            href: '/about'
        },
        {
            text: 'Contacto',
            href: '/contact'
        }
    ],
    socialLinks: [
        {
            text: 'Instagram',
            href: 'https://www.instagram.com/pipe__.__/'
        }
    ],
    // Video de presentación. Pega aquí el enlace de YouTube o de Google Drive
    // (por ejemplo 'https://youtu.be/XXXXXXXXXXX'). Si queda vacío, la sección no se muestra.
    videoUrl: '',
    hero: {
        title: 'Hola, bienvenido a mi e-portafolio',
        text: `Soy **Felipe López**, estudiante de Ingeniería de Sistemas con interés en el desarrollo de software en Java.
Me enfoco en aplicar buenas prácticas y metodologías estructuradas para construir sistemas eficientes y escalables.

Tengo experiencia con Spring Boot, desarrollo frontend con PrimeFaces y arquitectura MVC.
Actualmente fortalezco mis conocimientos en bases de datos y modelado de datos.

Aquí documento lo que he desarrollado en **Bases de Datos 2**: SQL avanzado, PL/SQL, NoSQL y el proyecto final. Cada evidencia explica el contexto, los objetivos, los resultados y lo aprendido, y enlaza al script completo en [GitHub](https://github.com/Philyppe/Philyppe.github.io/tree/main/scripts).

[Presentación personal](https://drive.google.com/file/d/1Kx6QXfA9Ne8fwohHOVL2BIYVHZYTv3vE/view?usp=drive_link)
`,
        image: {
            src: hero,
            alt: 'Persona sentada frente a un computador'
        },
        actions: [
            {
                text: 'Ver evidencias',
                href: '/evidencias'
            }
        ]
    },
    subscribe: {
        enabled: false,
        title: '',
        text: '',
        form: {
            action: '#'
        }
    },
    postsPerPage: 8
};

export default siteConfig;
