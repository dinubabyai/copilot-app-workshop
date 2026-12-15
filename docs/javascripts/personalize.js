/* Personalises the workshop for the reader and builds one-click links into the GitHub Copilot app.
 * Settings live in localStorage only; nothing is sent anywhere.
 * Prompts and repo names come from assets/workshop.config.json (shared with the CLI). */
(function () {
  var KEY = 'workshop.settings';
  var DEFAULTS = { owner: '', prefix: 'workshop-', host: 'github.com' };

  function load() {
    try {
      return Object.assign({}, DEFAULTS, JSON.parse(localStorage.getItem(KEY) || '{}'));
    } catch (e) {
      return Object.assign({}, DEFAULTS);
    }
  }

  function save(settings) {
    localStorage.setItem(KEY, JSON.stringify(settings));
  }

  function siteRoot() {
    return typeof __md_scope !== 'undefined' ? __md_scope : new URL('.', document.baseURI);
  }

  function repoUrl() {
    var link = document.querySelector('a.md-source');
    return link ? link.href : '';
  }

  var enc = encodeURIComponent;

  function appLink(path, params) {
    var query = params
      .map(function (p) {
        return enc(p[0]) + '=' + enc(p[1]);
      })
      .join('&');
    return 'ghapp://' + path + (query ? '?' + query : '');
  }

  function launcher(link) {
    return 'https://github.com/copilot/app/launch?open=' + enc(link);
  }

  function buildHref(el, s, cfg) {
    var full = function (key) {
      return s.owner + '/' + s.prefix + cfg.repos[key].name;
    };
    var d = el.dataset;
    switch (d.launch) {
      case 'session':
        return launcher(appLink('session/new', [['repo', full(d.repo)], ['mode', d.mode], ['prompt', cfg.prompts[d.prompt]]]));
      case 'project':
        return launcher(
          appLink('project/new', [['name', d.name], ['repo', full('api')], ['repo', full('web')]].concat(d.prompt ? [['prompt', cfg.prompts[d.prompt]]] : []))
        );
      case 'automation': {
        var a = cfg.automations[d.automation];
        return launcher(appLink('automations/new', [['name', a.name], ['trigger', a.trigger], ['time', a.time], ['prompt', cfg.prompts[a.prompt]]]));
      }
      case 'repo':
        return launcher(appLink(s.host + '/' + full(d.repo), []));
      case 'pull':
        return launcher(appLink(s.host + '/' + full(d.repo) + '/pull/' + d.number, []));
      case 'github':
        return 'https://' + s.host + '/' + full(d.repo) + (d.path ? '/' + d.path : '');
      default:
        return null;
    }
  }

  function replaceTokens(root, s) {
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    var nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    var url = repoUrl();
    nodes.forEach(function (node) {
      var text = node.nodeValue;
      if (!/YOUR-USERNAME|workshop-flight-ops-|WORKSHOP-REPO-URL/.test(text)) return;
      if (s.owner) text = text.split('YOUR-USERNAME').join(s.owner);
      text = text.split('workshop-flight-ops-').join(s.prefix + 'flight-ops-');
      if (url) text = text.split('WORKSHOP-REPO-URL').join(url);
      node.nodeValue = text;
    });
  }

  function settingsPanel(s, apply) {
    var box = document.createElement('details');
    box.className = 'workshop-settings';
    box.id = 'settings';
    box.open = !s.owner;
    box.innerHTML =
      '<summary>Your workshop settings (personalises every command and link on this site)</summary>' +
      '<label>GitHub username or organization <input name="owner" placeholder="octocat" autocomplete="off"></label>' +
      '<label>Repo name prefix <input name="prefix" autocomplete="off"></label>' +
      '<label>GitHub host <input name="host" autocomplete="off"></label>' +
      '<p class="hint">Defaults are fine unless you passed <code>--prefix</code> or <code>--host</code> to the setup command. Saved in your browser only.</p>' +
      '<button type="button" class="md-button md-button--primary">Save</button>';
    box.querySelector('[name=owner]').value = s.owner;
    box.querySelector('[name=prefix]').value = s.prefix;
    box.querySelector('[name=host]').value = s.host;
    box.querySelector('button').addEventListener('click', function () {
      var next = {
        owner: box.querySelector('[name=owner]').value.trim(),
        prefix: box.querySelector('[name=prefix]').value.trim(),
        host: box.querySelector('[name=host]').value.trim() || 'github.com',
      };
      save(next);
      apply(next);
    });
    return box;
  }

  function init() {
    var content = document.querySelector('.md-content__inner');
    if (!content) return;
    var original = content.innerHTML;
    var settings = load();
    var configPromise = fetch(new URL('assets/workshop.config.json', siteRoot())).then(function (r) {
      return r.json();
    });

    configPromise
      .then(function (cfg) {
        function apply(next) {
          content.innerHTML = original;
          mount(next, cfg);
        }
        function mount(s, config) {
          replaceTokens(content, s);
          content.querySelectorAll('[data-launch]').forEach(function (el) {
            var href = s.owner ? buildHref(el, s, config) : null;
            if (href) {
              el.href = href;
              el.classList.remove('disabled');
              el.removeAttribute('title');
            } else {
              el.href = '#settings';
              el.classList.add('disabled');
              el.title = 'Enter your GitHub username in "Your workshop settings" first';
            }
          });
          var h1 = content.querySelector('h1');
          if (h1) h1.insertAdjacentElement('afterend', settingsPanel(s, apply));
        }
        mount(settings, cfg);
      })
      .catch(function () {
        /* Offline preview or missing config: leave the page as written. */
      });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
