// Original fixture. The public example contains no origins, credentials or external reads.
const contract = {
  openapi: '3.1.0',
  info: { title: 'Relay · 가상 쇼핑몰', version: '1' },
  paths: {
    '/basket': {
      get: {
        responses: {
          '200': {
            description: '장바구니 조회',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['total'],
                  properties: { total: { type: 'integer', minimum: 0 } },
                },
              },
            },
          },
        },
      },
    },
    '/basket/items': { post: { responses: { '201': { description: '예제 범위 밖' } } } },
  },
} as const

export function basketReview(method: string, path: string) {
  if (method !== 'GET' || path !== '/basket') return null
  const schema = contract.paths[path].get.responses['200'].content['application/json'].schema
  return {
    operation: method + ' ' + path,
    field: schema.required[0],
    type: schema.properties.total.type,
    minimum: schema.properties.total.minimum,
  }
}
