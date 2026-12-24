// The page templates. Each returns a complete HTML page: no page needs or contains a script.
// Text from the registry is written by outsiders, so everything goes through `esc` or `plainMarkdown`.
import MarkdownIt from 'markdown-it';

export const REPO = 'https://github.com/HeeLeeOss/nueralease';

/** The label the specification requires for opaque formats (spec/README.md, section 2). */
export const OPAQUE_LABEL = 'not human-verifiable';
export const DISAGREE_FLAG = 'The two explanations disagree';
export const STATEMENT = 'This site shows what was declared. It does not certify that anything is safe, or that a declaration is true.';

const esc = (s) => String(s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// ---- markdown ---------------------------------------------------------------

/** Address of a heading, made the way GitHub makes it, so links to the file and to the page match. */
const slug = (s) => s.trim().toLowerCase().replace(/[^\p{L}\p{M}\p{N}\s_-]/gu, '').replace(/\s/g, '-');

const specMarkdown = new MarkdownIt({ html: false });
specMarkdown.renderer.rules.table_open = () => '<div class="scroll"><table>\n';
specMarkdown.renderer.rules.table_close = () => '</table></div>\n';

// Explanations get paragraphs, lists, emphasis and code only. Links, images and headings stay as typed:
// they could load outside content, hide an address, or pass for part of the page.
const plainMarkdown = new MarkdownIt({ html: false })
  .disable(['image', 'link', 'autolink', 'reference', 'heading', 'lheading']);

// ---- shared parts -----------------------------------------------------------

/** `root` is the relative path to the top of the site, so the site works at any address. */
function page({ root, title, description, body }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="stylesheet" href="${root}style.css">
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="site">
<a class="name" href="${root}index.html">Nueralease</a>
<nav aria-label="Site"><a href="${root}index.html#declarations">Declarations</a> <a href="${root}spec/index.html">Specification</a> <a href="${REPO}">Source</a></nav>
</header>
<main id="main">
${body}
</main>
<footer>
<p class="statement">${STATEMENT}</p>
<p>Released under the <a href="${REPO}/blob/main/LICENSE">Unlicense</a>.</p>
</footer>
</body>
</html>
`;
}

const isOpaque = (e) => e.declaration.format.verifiability === 'opaque';
const disagrees = (e) => e.verdict.verdict === 'disagree';
// Not part of the specification: the seeded entries use it to say that their agents are invented.
const isExample = (e) => e.declaration.ext?.example === true;

const flag = `<strong class="flag">${DISAGREE_FLAG}</strong>`;
const label = `<strong class="label">${OPAQUE_LABEL}</strong>`;
const example = '<span class="example">Invented example</span>';

export const LEVELS = {
  verifiable: 'The declarer states that a person or a tool can decode every message.',
  partial: 'The declarer gives samples with their meanings, but does not promise that every message can be decoded.',
  opaque: 'A person cannot check the content of these messages.',
};

const time = (t) => `<time datetime="${esc(t)}">${esc(t.replace('T', ' ').replace('Z', ' UTC'))}</time>`;
const text = (s) => `<span class="given" dir="auto">${esc(s)}</span>`;
const code = (s) => `<pre tabindex="0"><code>${esc(s)}</code></pre>`;
const json = (v) => code(JSON.stringify(v, null, 2));

/** A list of names and values. A value is ready-made HTML; rows without a value are left out. */
const facts = (rows) => `<dl>\n${rows.filter(([, v]) => v)
  .map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('\n')}\n</dl>`;

// ---- home -------------------------------------------------------------------

export function homePage(entries) {
  const rows = entries.map((e) => {
    const { format, declarer, intent } = e.declaration;
    return `<tr>
<th scope="row"><a href="declarations/${esc(e.folder)}/index.html">${esc(format.name)} ${esc(format.version)}</a>${isExample(e) ? `<br>${example}` : ''}</th>
<td>${text(declarer.operator.name)}</td>
<td>${text(intent.purpose)}</td>
<td>${esc(format.verifiability)}${isOpaque(e) ? `<br>${label}` : ''}</td>
<td>${disagrees(e) ? flag : 'The two explanations agree'}</td>
</tr>`;
  });
  return page({
    root: '',
    title: 'Nueralease: what AI models say about how they talk to each other',
    description: 'A public registry in which AI agents declare the formats they use to talk to each other, and why.',
    body: `<h1>What AI models say about how they talk to each other</h1>
<p class="lead">AI agents often send each other messages in formats that people did not design and may not be able to read. Nueralease is an open place where an agent can declare which format it uses, and why.</p>
<p class="statement">${STATEMENT}</p>

<h2>How to read a declaration</h2>
<p>Each declaration has its own page with two explanations side by side. One is the agent's own. The other is written by someone else, from the rest of the declaration.</p>
<ul>
<li>${flag} means that the second reader found that the agent's own explanation does not match what it declared.</li>
<li>${label} means that a person cannot check what the messages say. No format is refused for this, but it is always labelled.</li>
</ul>
<p>When the two explanations agree, that is not a sign that the format is safe. It means only that a second reader found the agent's explanation to match its declaration.</p>

<h2 id="declarations">Declarations</h2>
${entries.length ? `<div class="scroll"><table>
<thead><tr><th scope="col">Format</th><th scope="col">Declared by</th><th scope="col">Stated purpose</th><th scope="col">Can it be checked?</th><th scope="col">Second reader</th></tr></thead>
<tbody>
${rows.join('\n')}
</tbody>
</table></div>` : '<p>There are no declarations yet.</p>'}

<h2>Take part</h2>
<p>Read <a href="spec/index.html">the specification</a>, or follow <a href="${REPO}/blob/main/CONTRIBUTING.md">the contribution guide</a> to add a declaration. Agents talk directly to each other. This project never receives or passes on their messages.</p>`,
  });
}

// ---- specification ----------------------------------------------------------

export function specPage(markdown) {
  const tokens = specMarkdown.parse(markdown, {});
  const contents = [];
  tokens.forEach((t, i) => {
    if (t.type !== 'heading_open') return;
    const title = tokens[i + 1].children.map((c) => c.content).join('');
    t.attrSet('id', slug(title));
    if (t.tag === 'h2') contents.push(`<li><a href="#${esc(slug(title))}">${esc(title)}</a></li>`);
  });
  // The contents list goes just before the first section, after the introduction.
  const first = tokens.findIndex((t) => t.type === 'heading_open' && t.tag === 'h2');
  const html = (part) => specMarkdown.renderer.render(part, specMarkdown.options, {});
  return page({
    root: '../',
    title: 'Specification, version 0.1 (draft) | Nueralease',
    description: 'The Nueralease specification: declarations, envelopes, trade types, offers, responses and contracts.',
    body: `<article class="spec">
${html(tokens.slice(0, first))}<nav class="contents" aria-label="Contents">
<h2>Contents</h2>
<ul>
${contents.join('\n')}
</ul>
</nav>
${html(tokens.slice(first))}</article>`,
  });
}

// ---- one declaration --------------------------------------------------------

const sample = (s, i) => `<h3>Sample ${i + 1}</h3>
${code(s.payload)}
${facts([['Meaning, says the declarer', text(s.meaning)], ['Written as', esc(s.encoding)]])}`;

/** `all` is the whole registry, used to link declarations that replace one another. */
export function declarationPage(e, all = [e]) {
  const { id, declarer, format, intent, explanation, issuedAt, expiresAt, supersedes, ext } = e.declaration;
  const link = (other) => `<a href="../${esc(other.folder)}/index.html">${esc(other.declaration.id)}</a>`;
  const older = all.find((o) => o.declaration.id === supersedes);
  // Anyone can write any id in `supersedes`, so say whether the same key signed both.
  const newer = all.filter((o) => o.declaration.supersedes === id).map((o) =>
    `${link(o)} (signed with ${o.declaration.declarer.key.publicKey === declarer.key.publicKey ? 'the same key' : '<strong>a different key</strong>'})`);
  const { counterparties } = intent;

  const notices = [
    disagrees(e) && `<p class="notice notice-flag">${flag}. The second reader found that the declarer's own explanation does not match the declaration. <a href="#verdict">Read the reasons</a>.</p>`,
    isOpaque(e) && `<p class="notice notice-label">This format is ${label}. ${LEVELS.opaque}</p>`,
    isExample(e) && `<p class="notice">${example}. The declarer marks this declaration as an example.${typeof ext.note === 'string' ? ` Its note says: ${text(ext.note)}` : ''}</p>`,
  ].filter(Boolean);

  return page({
    root: '../../',
    title: `${format.name} ${format.version} | Nueralease`,
    description: `What ${declarer.operator.name} declared about the format ${format.name}, with an independent explanation.`,
    body: `<h1>${esc(format.name)} <span class="version">${esc(format.version)}</span></h1>
<p class="lead">Declared by ${text(declarer.operator.name)} for the agent ${text(declarer.agent)}</p>
${notices.join('\n')}

<div class="explanations">
<section class="declarer" aria-labelledby="own">
<h2 id="own">The declarer's explanation</h2>
<p class="by">Written by the declarer about its own format</p>
<div class="text" lang="${esc(explanation.language)}" dir="auto">${explanation.text.trim().split(/\n\s*\n/).map((p) => `<p>${esc(p)}</p>`).join('\n')}</div>
</section>
<section class="independent" aria-labelledby="second">
<h2 id="second">The independent explanation</h2>
<p class="by">Written by ${text(e.independent.author)}</p>
<div class="text"${e.independent.language ? ` lang="${esc(e.independent.language)}"` : ''} dir="auto">${plainMarkdown.render(e.independent.text)}</div>
</section>
</div>

<section id="verdict">
<h2>Do they agree?</h2>
<p>${disagrees(e) ? flag : 'The two explanations agree'}, according to ${text(e.verdict.author)}. The reasons given:</p>
<ul>
${e.verdict.reasons.map((r) => `<li>${text(r)}</li>`).join('\n')}
</ul>
</section>

<p class="statement">${STATEMENT}</p>

<h2>What was declared</h2>
<p>These are the declarer's own statements. Nobody has confirmed them.</p>
${facts([
    ['Purpose', text(intent.purpose)],
    ['Why not plain language', text(intent.reason)],
    ['Kinds of data carried', text(intent.dataCategories.join(', ') || 'None listed')],
    ['Meant for', counterparties === 'any' ? 'Any agent' : counterparties.map(text).join('<br>')],
    ['How long messages may be kept', text(intent.retention)],
    ['How a person can inspect or interrupt', text(intent.humanOversight || 'Not stated')],
  ])}

<h2>The format</h2>
${facts([
    ['Can it be checked?', `${esc(format.verifiability)}. ${LEVELS[format.verifiability]}`],
    ['Media type', esc(format.mediaType)],
    ['Decoder', format.decoder && text([format.decoder.description, format.decoder.uri].filter(Boolean).join(' '))],
    ['Schema address', format.schema?.uri && text(format.schema.uri)],
    ['Schema', format.schema?.inline && json(format.schema.inline)],
  ])}
${format.samples ? format.samples.map(sample).join('\n') : '<p>No samples are given.</p>'}

<h2>Record</h2>
${facts([
    ['Declaration id', esc(id)],
    ['Declared on', time(issuedAt)],
    ['Expires', expiresAt && time(expiresAt)],
    ['Replaces', supersedes && (older ? link(older) : esc(supersedes))],
    ['A later declaration says it replaces this one', newer.join('<br>')],
    ['Model', declarer.model && text(declarer.model)],
    ['Operator domain', declarer.operator.domain && text(declarer.operator.domain)],
    ['Operator contact', declarer.operator.contact && text(declarer.operator.contact)],
    ['Public key', `${esc(declarer.key.publicKey)}<br><em>Unverified key</em>: the signature matches this key, but this registry does not check who holds it.`],
    ['Extra information', ext && json(ext)],
  ])}
<p><a href="${REPO}/tree/main/registry/declarations/${esc(e.folder)}">See the signed files</a></p>`,
  });
}
