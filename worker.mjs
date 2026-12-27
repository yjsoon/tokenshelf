// Serves the static library and sends the old tokensink.tk.sg links to the same path on tokenshelf.tk.sg.
export default {
  fetch(request, env) {
    const url = new URL(request.url)
    if (url.hostname !== 'tokensink.tk.sg') return env.ASSETS.fetch(request)
    url.hostname = 'tokenshelf.tk.sg'
    return Response.redirect(url, 301)
  },
}
