const $ = (id) => document.getElementById(id)
const form = $('editor'),
  fields = form.elements,
  choices = $('entries')
let posts = [],
  revision,
  original = '',
  edited = false,
  customSlug = false

function message(text, error = false) {
  $('status').dataset.error = String(error)
  $('status').textContent = text
}
async function request(options) {
  const response = await fetch('/editor/posts', options)
  const result = await response.json()
  if (!response.ok) throw Error(result.error)
  return result
}
function showPosts(result) {
  posts = result.posts
  revision = result.revision
  choices.replaceChildren(new Option('New article', ''), ...posts.map((p) => new Option(p.title, p.slug)))
  choices.value = original
}
function preview() {
  $('headline').textContent = fields.title.value || 'Your headline'
  $('category').textContent = [
    fields.game.selectedOptions[0].text,
    fields.category.value,
    fields.date.value,
  ].join('  /  ')
  $('cover').src = fields.image.value
  $('body').textContent = fields.body.value
}
function load(slug) {
  const p = posts.find((p) => p.slug === slug)
  original = p?.slug ?? ''
  form.reset()
  const today = new Date()
  today.setMinutes(today.getMinutes() - today.getTimezoneOffset())
  fields.date.value = today.toISOString().slice(0, 10)
  if (p) {
    for (const name of ['title', 'slug', 'category', 'date', 'game', 'image'])
      fields[name].value = p[name] ?? ''
    fields.body.value = p.body.join('\n\n')
  }
  fields.slug.readOnly = !!p
  $('open').hidden = !p
  if (p) $('open').href = '/news/' + p.slug
  edited = false
  customSlug = !!p
  document.querySelector('h1').textContent = p ? 'Edit a post' : 'Write a post'
  message('')
  preview()
}

choices.onchange = () => {
  if (edited && !window.confirm('Discard the unsaved changes to this post?')) {
    choices.value = original
    return
  }
  load(choices.value)
}
form.oninput = (e) => {
  if (e.target === fields.slug) customSlug = !!fields.slug.value
  if (e.target === fields.title && !customSlug)
    fields.slug.value = fields.title.value
      .normalize('NFKD')
      .toLowerCase()
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .slice(0, 90)
      .replace(/(^-|-$)/g, '')
  edited = true
  message('Unsaved changes')
  $('open').hidden = true
  preview()
}
window.addEventListener('beforeunload', (e) => {
  if (edited) {
    e.preventDefault()
    e.returnValue = true
  }
})
form.onsubmit = async (e) => {
  e.preventDefault()
  const post = Object.fromEntries(new FormData(form))
  post.body = post.body.trim().split(/\n\s*\n/)
  choices.disabled = fields[0].disabled = true
  try {
    const result = await request({
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ post, revision, original }),
    })
    original = post.slug
    showPosts(result)
    load(original)
    message('Saved to this computer. The public site is unchanged.')
  } catch (error) {
    message(error.message, true)
  } finally {
    choices.disabled = fields[0].disabled = false
  }
}
try {
  const result = await request()
  showPosts(result)
  fields.category.replaceChildren(...result.categories.map((c) => new Option(c, c)))
  fields.game.replaceChildren(
    new Option('Studio (general)', ''),
    ...result.games.map((g) => new Option(g.name, g.slug)),
  )
  fields.image.replaceChildren(...result.covers.map((c) => new Option(c.label, c.image)))
  choices.disabled = fields[0].disabled = false
  load('')
} catch (error) {
  message(error.message, true)
}
