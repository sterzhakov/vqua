const { html } = require('vqua')
const vqua2string = require('../index')

describe('Safe html serialization', () => {

  xit('escapes text content', () => {

    const string = vqua2string([
      html.p({}, '<script>alert(1)</script> & text')
    ])

    expect(string).toBe(
      '<p>&lt;script&gt;alert(1)&lt;/script&gt; &amp; text</p>'
    )

  })

  xit('escapes attribute values', () => {

    const string = vqua2string([
      html.div({ title: '" onmouseover="alert(1)' })
    ])

    expect(string).toBe(
      '<div title="&quot; onmouseover=&quot;alert(1)"></div>'
    )

  })

})
