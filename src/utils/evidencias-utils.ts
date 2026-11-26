// Convierte el id de una entrada de la colección "evidencias" en categoría + slug.
//   "sql/metodos-join"  -> { category: 'sql', slug: 'metodos-join', isIndex: false }
//   "sql/index" o "sql" -> { category: 'sql', slug: '',             isIndex: true  }
export function parseEvidenceId(id: string) {
    const parts = id.replace(/\.(md|mdx)$/, '').split('/');
    const category = parts[0];
    const rest = parts.slice(1);
    const isIndex = rest.length === 0 || (rest.length === 1 && rest[0] === 'index');
    return { category, slug: isIndex ? '' : rest.join('/'), isIndex };
}

// URL pública de una entrada (categoría o ejercicio).
export function evidenceHref(id: string) {
    const { category, slug, isIndex } = parseEvidenceId(id);
    return isIndex ? `/evidencias/${category}/` : `/evidencias/${category}/${slug}/`;
}

// Convierte un enlace normal de YouTube o Google Drive en uno que se pueda incrustar.
export function toEmbedUrl(url: string) {
    try {
        const u = new URL(url);
        if (u.hostname === 'youtu.be') return `https://www.youtube.com/embed/${u.pathname.slice(1)}`;
        if (u.hostname.endsWith('youtube.com')) {
            if (u.pathname.startsWith('/embed/')) return url;
            const v = u.searchParams.get('v');
            if (v) return `https://www.youtube.com/embed/${v}`;
        }
        if (u.hostname === 'drive.google.com') {
            const m = u.pathname.match(/\/file\/d\/([^/]+)/);
            if (m) return `https://drive.google.com/file/d/${m[1]}/preview`;
        }
    } catch {
        // URL inválida: se devuelve tal cual
    }
    return url;
}
