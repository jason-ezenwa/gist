import { createCn } from 'cn/config'

// Registers the type roles, control heights and named radii so a caller's class replaces the
// default instead of stacking, and a colour class never swallows a type role.
export const cn = createCn({
  extend: {
    theme: {
      spacing: ['control', 'control-sm', 'control-lg', 'field', 'field-lg'],
      radius: ['tag', 'touch', 'group'],
    },
    classGroups: {
      'font-size': [
        {
          text: [
            'title',
            'subtitle',
            'name',
            'control-lg',
            'question',
            'reading',
            'reading-strong',
            'ui',
            'ui-strong',
            'ui-current',
            'small',
            'small-strong',
            'caption',
            'tab',
            'tile',
            'score',
            'label',
            'pill',
            'doc-title',
            'doc-body',
            'doc-caps',
            'wordmark',
            'field',
            'nav-label',
            'nav-label-current',
          ],
        },
      ],
    },
  },
})
