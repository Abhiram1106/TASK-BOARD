import { Schema, model, type InferSchemaType } from "mongoose";

const taskCommentSchema = new Schema(
  {
    id: { type: String, required: true },
    text: { type: String, required: true, trim: true },
    createdAt: { type: Date, required: true },
  },
  { _id: false },
);

const taskSubtaskSchema = new Schema(
  {
    id: { type: String, required: true },
    title: { type: String, required: true, trim: true },
    done: { type: Boolean, required: true, default: false },
  },
  { _id: false },
);

const taskSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 255 },
    description: { type: String, default: null, trim: true, maxlength: 500 },
    priority: {
      type: String,
      enum: ["Low", "Medium", "High"],
      required: true,
    },
    status: {
      type: String,
      enum: ["To Do", "In Progress", "Done"],
      required: true,
      default: "To Do",
    },
    dueDate: { type: Date, default: null },
    tags: {
      type: [String],
      default: [],
      validate: {
        validator: (value: string[]) => value.length <= 10,
        message: "A task can have at most 10 tags",
      },
    },
    subtasks: { type: [taskSubtaskSchema], default: [] },
    comments: { type: [taskCommentSchema], default: [] },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

taskSchema.index({ status: 1, priority: 1, createdAt: -1 });
taskSchema.index({ dueDate: 1 });
taskSchema.index({ title: "text", description: "text", tags: "text" });

export type TaskDocument = InferSchemaType<typeof taskSchema> & {
  _id: { toString(): string };
  createdAt: Date;
  updatedAt: Date;
};

export const TaskModel = model("Task", taskSchema);
