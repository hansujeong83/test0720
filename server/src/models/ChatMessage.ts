import mongoose, { Document, Schema } from 'mongoose';

export interface IChatMessage extends Document {
  childId: number;
  sessionId: string;
  sender: 'user' | 'ai';
  message: string;
  messageType: 'text' | 'emotion' | 'activity' | 'assessment' | 'greeting' | 'response';
  emotionBefore?: string;
  emotionAfter?: string;
  aiModel: string;
  responseTime?: number;
  timestamp: Date;
  metadata?: {
    sentiment?: number;
    intent?: string;
    entities?: any[];
    confidence?: number;
    sessionType?: string;
    currentEmotion?: string;
    childInfo?: {
      name: string;
      diagnosis: string[];
    };
    respondingTo?: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

const ChatMessageSchema = new Schema<IChatMessage>({
  childId: {
    type: Number,
    required: true,
    index: true
  },
  sessionId: {
    type: String,
    required: true,
    index: true
  },
  sender: {
    type: String,
    required: true,
    enum: ['user', 'ai']
  },
  message: {
    type: String,
    required: true,
    maxlength: 2000
  },
  messageType: {
    type: String,
    required: true,
    enum: ['text', 'emotion', 'activity', 'assessment', 'greeting', 'response'],
    default: 'text'
  },
  timestamp: {
    type: Date,
    required: true,
    default: Date.now
  },
  emotionBefore: {
    type: String,
    maxlength: 50
  },
  emotionAfter: {
    type: String,
    maxlength: 50
  },
  aiModel: {
    type: String,
    required: true,
    default: 'gpt-3.5-turbo'
  },
  responseTime: {
    type: Number // milliseconds
  },
  metadata: {
    sentiment: {
      type: Number,
      min: -1,
      max: 1
    },
    intent: String,
    entities: [Schema.Types.Mixed],
    confidence: {
      type: Number,
      min: 0,
      max: 1
    }
  }
}, {
  timestamps: true
});

// Indexes for better query performance
ChatMessageSchema.index({ childId: 1, createdAt: -1 });
ChatMessageSchema.index({ sessionId: 1, createdAt: 1 });
ChatMessageSchema.index({ sender: 1, messageType: 1 });

export const ChatMessage = mongoose.model<IChatMessage>('ChatMessage', ChatMessageSchema);