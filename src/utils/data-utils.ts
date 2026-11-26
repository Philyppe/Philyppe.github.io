type Dated = { data: { publishDate: Date | string } };

export function sortItemsByDateDesc(itemA: Dated, itemB: Dated) {
    return new Date(itemB.data.publishDate).getTime() - new Date(itemA.data.publishDate).getTime();
}
