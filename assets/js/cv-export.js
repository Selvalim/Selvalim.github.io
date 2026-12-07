// One renderer for both the browser download and the PDF verification script.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory;
  else root.buildAcademicCV = factory;
})(typeof window === 'undefined' ? this : window, function (document, portraitData) {
  var ink = '#253e38';
  var accent = '#23675b';
  // Twemoji graphics © Twitter and contributors, CC BY 4.0.
  // https://github.com/twitter/twemoji — https://creativecommons.org/licenses/by/4.0/
  var awardIcons = {"🏆": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 36 36\"><path fill=\"#FFAC33\" d=\"M5.123 5h6C12.227 5 13 4.896 13 6V4c0-1.104-.773-2-1.877-2h-8c-2 0-3.583 2.125-3 5 0 0 1.791 9.375 1.917 9.958C2.373 18.5 4.164 20 6.081 20h6.958c1.105 0-.039-1.896-.039-3v-2c0 1.104-.773 2-1.877 2h-4c-1.104 0-1.833-1.042-2-2S3.539 7.667 3.539 7.667C3.206 5.75 4.018 5 5.123 5zm25.812 0h-6C23.831 5 22 4.896 22 6V4c0-1.104 1.831-2 2.935-2h8c2 0 3.584 2.125 3 5 0 0-1.633 9.419-1.771 10-.354 1.5-2.042 3-4 3h-7.146C21.914 20 22 18.104 22 17v-2c0 1.104 1.831 2 2.935 2h4c1.104 0 1.834-1.042 2-2s1.584-7.333 1.584-7.333C32.851 5.75 32.04 5 30.935 5zM20.832 22c0-6.958-2.709 0-2.709 0s-3-6.958-3 0-3.291 10-3.291 10h12.292c-.001 0-3.292-3.042-3.292-10z\"/><path fill=\"#FFCC4D\" d=\"M29.123 6.577c0 6.775-6.77 18.192-11 18.192-4.231 0-11-11.417-11-18.192 0-5.195 1-6.319 3-6.319 1.374 0 6.025-.027 8-.027l7-.001c2.917-.001 4 .684 4 6.347z\"/><path fill=\"#C1694F\" d=\"M27 33c0 1.104.227 2-.877 2h-16C9.018 35 9 34.104 9 33v-1c0-1.104 1.164-2 2.206-2h13.917c1.042 0 1.877.896 1.877 2v1z\"/><path fill=\"#C1694F\" d=\"M29 34.625c0 .76.165 1.375-1.252 1.375H8.498C7.206 36 7 35.385 7 34.625v-.25C7 33.615 7.738 33 8.498 33h19.25c.759 0 1.252.615 1.252 1.375v.25z\"/></svg>", "🏅": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 36 36\"><path fill=\"#55ACEE\" d=\"M18 8l-7-8H0l14 17 11.521-4.75z\"/><path fill=\"#3B88C3\" d=\"M25 0l-7 8 5.39 7.312 1.227-1.489L36 0z\"/><path fill=\"#FFAC33\" d=\"M23.26 16.026c.08-.217.131-.448.131-.693 0-1.104-.896-2-2-2h-6.667c-1.105 0-2 .896-2 2 0 .245.05.476.131.693-3.258 1.826-5.464 5.307-5.464 9.307C7.391 31.224 12.166 36 18.058 36c5.891 0 10.667-4.776 10.667-10.667-.001-4-2.206-7.481-5.465-9.307z\"/><circle fill=\"#FFD983\" cx=\"18.058\" cy=\"25.333\" r=\"8\"/><path fill=\"#FFAC33\" d=\"M21.278 30.634c-.142 0-.284-.044-.406-.131L18 28.444l-2.871 2.059c-.245.175-.573.175-.816-.003-.243-.176-.345-.489-.255-.774l1.071-3.456-2.845-2.005c-.242-.178-.342-.492-.25-.778.093-.285.358-.479.659-.481l3.524-.005 1.122-3.37c.095-.285.361-.477.662-.477.3 0 .567.192.662.477l1.103 3.37 3.542.005c.301.002.567.196.659.481.093.286-.008.599-.25.778l-2.846 2.005 1.071 3.456c.092.286-.012.598-.254.774-.123.09-.267.134-.41.134z\"/></svg>"};
  function clean(text) { return text.replace(/\s+/g, ' ').replace(/[\u2013\u2014]/g, '-'); }
  function inline(node, inherited) {
    var style = Object.assign({}, inherited || {});
    if (node.nodeType === 3) return [Object.assign({ text: clean(node.textContent) }, style)];
    if (node.nodeType !== 1) return [];
    if (node.tagName === 'STRONG' || node.classList.contains('me')) style.bold = true;
    if (node.classList.contains('me')) style.decoration = 'underline';
    if (node.tagName === 'A') {
      style.link = node.getAttribute('href');
      style.color = accent;
    }
    if (node.style.color) {
      // CSSOM serializes hex colors as rgb(); pdfmake expects hex colors.
      var rgb = node.style.color.match(/^rgb\(\s*(\d+),\s*(\d+),\s*(\d+)\s*\)$/);
      style.color = rgb ? '#' + rgb.slice(1).map(function (value) {
        return Number(value).toString(16).padStart(2, '0');
      }).join('') : node.style.color;
    }
    if (node.style.fontWeight === 'bold') style.bold = true;
    return Array.from(node.childNodes).reduce(function (runs, child) {
      return runs.concat(inline(child, style));
    }, []);
  }
  function paragraph(node, options) {
    return Object.assign({ text: inline(node), margin: [0, 0, 0, 4] }, options || {});
  }
  var header = document.querySelector('.cv-header');
  var headerText = [
    { text: 'CURRICULUM VITAE', fontSize: 8, characterSpacing: 1.5, color: '#64786c', margin: [0, 0, 0, 8] },
    { text: header.querySelector('h1').textContent, fontSize: 25, bold: true, margin: [0, 0, 0, 6] },
    paragraph(header.querySelector('.cv-position')),
    paragraph(header.querySelector('.cv-contact'), { fontSize: 9 })
  ];
  var content = [
    portraitData ? { unbreakable: true, columns: [
      { width: '*', stack: headerText },
      { width: 60, image: portraitData, fit: [60, 84], alignment: 'right' }
    ], columnGap: 18 } : { stack: headerText },
    { canvas: [{ type: 'line', x1: 0, y1: 6, x2: 503, y2: 6, lineWidth: 1.3, lineColor: accent }], margin: [0, 0, 0, 6] }
  ];
  document.querySelectorAll('.cv-section').forEach(function (section) {
    content.push({ text: section.querySelector('h2').textContent, fontSize: 12, bold: true, color: accent, margin: [0, 11, 0, 6], headlineLevel: 1 });
    Array.from(section.children).forEach(function (element) {
      if (element.tagName === 'H2') return;
      if (element.tagName === 'P') { content.push(paragraph(element)); return; }
      if (element.tagName !== 'UL' && element.tagName !== 'OL') return;
      Array.from(element.children).forEach(function (li, index) {
        var stack;
        if (li.classList.contains('cv-publication')) {
          stack = Array.from(li.children).map(function (p, pIndex) {
            var copy = p.cloneNode(true);
            if (pIndex > 0) copy.querySelectorAll('a').forEach(function (link) { link.remove(); });
            if (!copy.textContent.trim()) return null;
            var award = copy.textContent.trim().match(/^\((🏆|🏅)\s+(.+)\)$/u);
            if (award) {
              return { columns: [
                { width: 4, text: '(' },
                { width: 10, svg: awardIcons[award[1]] },
                { width: '*', text: award[2] + ')' }
              ], columnGap: 2, color: '#c12c1f', bold: true, fontSize: 9, margin: [0, 0, 0, 2] };
            }
            return paragraph(copy, { bold: pIndex === 0, fontSize: pIndex < 2 ? 9.5 : 9, margin: [0, 0, 0, 2] });
          }).filter(Boolean);
        } else {
          var copy = li.cloneNode(true);
          var nested = copy.querySelector('ul');
          if (nested) nested.remove();
          stack = [paragraph(copy)];
          if (nested) stack.push({ ul: Array.from(nested.children).map(function (item) { return { text: inline(item) }; }), margin: [0, 0, 0, 0], fontSize: 9 });
        }
        content.push({ unbreakable: true, columns: [
          { width: 18, text: element.tagName === 'OL' ? (index + 1) + '.' : '•' },
          { width: '*', stack: stack }
        ], margin: [0, 0, 0, li.classList.contains('cv-publication') ? 6 : 4] });
      });
    });
  });
  var paginated = [];
  for (var i = 0; i < content.length; i++) {
    if (content[i].headlineLevel === 1 && content[i + 1]) {
      paginated.push({ unbreakable: true, stack: [content[i], content[++i]] });
    } else paginated.push(content[i]);
  }
  return {
    info: { title: 'Xiaolin Wen - Academic CV', author: 'Xiaolin Wen' },
    pageSize: 'A4', pageMargins: [46, 44, 46, 44],
    defaultStyle: { font: 'Roboto', fontSize: 9.5, lineHeight: 1.1, color: ink },
    content: paginated,
    footer: function (page, pages) { return { text: page + ' / ' + pages, alignment: 'right', margin: [0, 12, 46, 0], fontSize: 8, color: '#64786c' }; },
    pageBreakBefore: function (current, following) { return current.headlineLevel === 1 && following.length === 0; }
  };
});
