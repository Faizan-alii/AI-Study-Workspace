import { Body, Controller, Param, Post, Res, UseGuards } from '@nestjs/common';
import { Response } from 'express';
import { ChatService } from './chat.service';
import { SendMessageDto } from './dto/send-message.dto';
import { RateLimit, RateLimitGuard } from '../common/guards/rate-limit.guard';

@Controller('documents')
@UseGuards(RateLimitGuard)
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  /**
   * Streams the assistant's answer as Server-Sent Events.
   * Event types sent to the client:
   *   event: token   -> { text: string }        (append to the message)
   *   event: sources -> ChatSource[]             (render as citations)
   *   event: done    -> {}                       (stream finished)
   *   event: error   -> { message: string }      (surface a friendly error)
   */
  @Post(':id/chat')
  @RateLimit({ name: 'chat', limit: 20, windowMs: 60_000 })
  async chat(@Param('id') id: string, @Body() dto: SendMessageDto, @Res() res: Response) {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const write = (event: string, payload: unknown) => {
      res.write(`event: ${event}\n`);
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    };

    try {
      for await (const part of this.chatService.streamAnswer(id, dto.message)) {
        if (part.type === 'token') {
          write('token', { text: part.data });
        } else if (part.type === 'sources') {
          write('sources', part.data);
        }
      }
      write('done', {});
    } catch (err: any) {
      write('error', { message: err?.message ?? 'The AI chat stream failed. Please try again.' });
    } finally {
      res.end();
    }
  }
}
