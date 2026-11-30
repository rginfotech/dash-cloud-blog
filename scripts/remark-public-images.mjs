// The admin saves body images as "images/posts/x.jpg". Astro would treat that as a
// local file next to the post and fail the build, so point it at the public folder.
import { visit } from 'unist-util-visit';

export default function remarkPublicImages({ base = '/blog' } = {}) {
  return (tree) => {
    visit(tree, 'image', (node) => {
      const url = node.url ?? '';
      if (/^(https?:)?\/\//.test(url) || url.startsWith('/') || url.startsWith('data:')) return;
      node.url = `${base}/${url.replace(/^\.?\/*/, '')}`;
    });
  };
}
