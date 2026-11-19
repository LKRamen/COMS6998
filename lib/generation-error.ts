/** Only deliberately written user-facing messages may be persisted or returned by background workers. */
export class GenerationError extends Error {}
/** Only availability failures may switch providers; never use for safety or validation errors. */
export class TransientGenerationError extends GenerationError {}
