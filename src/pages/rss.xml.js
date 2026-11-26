import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';
import siteConfig from '../data/site-config.ts';
import { sortItemsByDateDesc } from '../utils/data-utils.ts';
import { evidenceHref } from '../utils/evidencias-utils.ts';

export async function GET(context) {
    const posts = (await getCollection('evidencias')).filter((post) => !post.data.isCategory).sort(sortItemsByDateDesc);

    return rss({
        title: siteConfig.title,
        description: siteConfig.description,
        site: context.site,
        items: posts.map((item) => ({
            title: item.data.title,
            description: item.data.excerpt,
            link: evidenceHref(item.id),
            pubDate: new Date(item.data.publishDate)
        }))
    });
}
