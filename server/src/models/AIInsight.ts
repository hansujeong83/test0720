import mongoose, { Document, Schema } from 'mongoose';

export interface IAIInsight extends Document {
  childId: number;
  sessionId: string;
  insightType: 'emotional_pattern' | 'learning_style' | 'attention_span' | 'social_skills' | 'cognitive_development';
  title: string;
  content: string;
  confidence: number;
  tags: string[];
  metrics: any;
  insights: {
    summary: string;
    keyFindings: string[];
    recommendations: string[];
    confidenceScore: number;
    dataPoints: any[];
  };
  aiModel: string;
  processingTime: number;
  validatedBy?: string; // expert validation
  parentFeedback?: {
    rating: number;
    comment: string;
    feedbackDate: Date;
  };
  createdAt: Date;
  updatedAt: Date;
}

const AIInsightSchema = new Schema<IAIInsight>({
  childId: {
    type: Number,
    required: true,
    index: true
  },
  sessionId: {
    type: String,
    required: true
  },
  insightType: {
    type: String,
    required: true,
    enum: ['emotional_pattern', 'learning_style', 'attention_span', 'social_skills', 'cognitive_development']
  },
  title: {
    type: String,
    required: true,
    maxlength: 200
  },
  content: {
    type: String,
    required: true,
    maxlength: 2000
  },
  confidence: {
    type: Number,
    required: true,
    min: 0,
    max: 1
  },
  tags: [{
    type: String,
    maxlength: 50
  }],
  metrics: {
    type: Schema.Types.Mixed
  },
  insights: {
    summary: {
      type: String,
      required: true,
      maxlength: 1000
    },
    keyFindings: [{
      type: String,
      maxlength: 200
    }],
    recommendations: [{
      type: String,
      maxlength: 300
    }],
    confidenceScore: {
      type: Number,
      required: true,
      min: 0,
      max: 1
    },
    dataPoints: [Schema.Types.Mixed]
  },
  aiModel: {
    type: String,
    required: true
  },
  processingTime: {
    type: Number,
    required: true
  },
  validatedBy: {
    type: String
  },
  parentFeedback: {
    rating: {
      type: Number,
      min: 1,
      max: 5
    },
    comment: {
      type: String,
      maxlength: 500
    },
    feedbackDate: {
      type: Date,
      default: Date.now
    }
  }
}, {
  timestamps: true
});

// Indexes
AIInsightSchema.index({ childId: 1, insightType: 1, createdAt: -1 });
AIInsightSchema.index({ createdAt: -1 });

export const AIInsight = mongoose.model<IAIInsight>('AIInsight', AIInsightSchema);