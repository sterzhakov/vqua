const { TAG_TYPE, TEXT_TYPE } = require('vqua/lib/constants/nodeTypes')
const vqua2string = require('../index')

describe('Safe html serialization', () => {

  it('escapes text content', () => {

    const string = vqua2string([
      { type: TAG_TYPE, tag: 'p', props: {}, childs: [
        { type: TEXT_TYPE, text: '<example> & text', childs: [] }
      ] }
    ])

    expect(string).toBe(
      '<p>&lt;example&gt; &amp; text</p>'
    )

  })

  it('escapes attribute values', () => {

    const string = vqua2string([
      { type: TAG_TYPE, tag: 'div', props: { title: 'A "quote" & <tag>' }, childs: [] }
    ])

    expect(string).toBe(
      '<div title="A &quot;quote&quot; &amp; &lt;tag&gt;"></div>'
    )

  })

})
