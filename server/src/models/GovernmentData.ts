import mongoose, { Document, Schema } from 'mongoose';

export interface IGovernmentData extends Document {
  apiSource: 'rural_development' | 'tourism_foundation' | 'agriculture_tech' | 'education_innovation' | 'korea_tourism';
  dataType: string;
  region?: string;
  data: any;
  metadata: {
    fetchedAt: Date;
    dataVersion: string;
    recordCount: number;
    apiEndpoint: string;
    responseTime: number;
  };
  validUntil: Date;
  tags: string[];
  searchKeywords: string[];
  createdAt: Date;
  updatedAt: Date;
}

const GovernmentDataSchema = new Schema<IGovernmentData>({
  apiSource: {
    type: String,
    required: true,
    enum: ['rural_development', 'tourism_foundation', 'agriculture_tech', 'education_innovation', 'korea_tourism'],
    index: true
  },
  dataType: {
    type: String,
    required: true,
    index: true
  },
  region: {
    type: String,
    index: true
  },
  data: {
    type: Schema.Types.Mixed,
    required: true
  },
  metadata: {
    fetchedAt: {
      type: Date,
      required: true,
      default: Date.now
    },
    dataVersion: {
      type: String,
      required: true
    },
    recordCount: {
      type: Number,
      required: true
    },
    apiEndpoint: {
      type: String,
      required: true
    },
    responseTime: {
      type: Number,
      required: true
    }
  },
  validUntil: {
    type: Date,
    required: true,
    index: true
  },
  tags: [{
    type: String,
    index: true
  }],
  searchKeywords: [{
    type: String,
    index: true
  }]
}, {
  timestamps: true
});

// Compound indexes for complex queries
GovernmentDataSchema.index({ apiSource: 1, dataType: 1, region: 1 });
GovernmentDataSchema.index({ validUntil: 1, apiSource: 1 });
GovernmentDataSchema.index({ tags: 1, searchKeywords: 1 });

// Text search index
GovernmentDataSchema.index({
  dataType: 'text',
  tags: 'text',
  searchKeywords: 'text'
});

export const GovernmentData = mongoose.model<IGovernmentData>('GovernmentData', GovernmentDataSchema);