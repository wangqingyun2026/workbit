import { logger } from './logger'

const FEISHU_WEBHOOK_URL = process.env.FEISHU_WEBHOOK_URL || ''

export async function sendFeishuMessage(params: { title: string; content: string }): Promise<boolean> {
  if (!FEISHU_WEBHOOK_URL) {
    logger.warn('FEISHU_WEBHOOK_URL not configured')
    return false
  }
  try {
    const response = await fetch(FEISHU_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        msg_type: 'interactive',
        card: {
          header: {
            title: { tag: 'plain_text', content: params.title },
            template: 'blue',
          },
          elements: [
            {
              tag: 'div',
              text: { tag: 'lark_md', content: params.content },
            },
          ],
        },
      }),
    })
    const result = await response.json()
    return result.code === 0
  } catch (error) {
    logger.error('Feishu webhook failed:', error)
    return false
  }
}
