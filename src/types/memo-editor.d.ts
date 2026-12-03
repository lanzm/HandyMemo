declare module '@/components/memo-editor/MemoEditor.vue' {
  import type { DefineComponent } from 'vue';
  const component: DefineComponent<Record<string, unknown>, Record<string, unknown>, unknown>;
  export default component;
}

declare module '@/components/memo-editor/MemoToolbar.vue' {
  import type { DefineComponent } from 'vue';
  const component: DefineComponent<Record<string, unknown>, Record<string, unknown>, unknown>;
  export default component;
}

declare module '@/components/memo-editor/editorStore.js' {
  const store: {
    actions: {
      getEditor: (eid: string) => unknown;
      setFormats: (formats: Record<string, unknown>) => void;
    };
  };
  export default store;
}

declare module '@/components/memo-editor/editorUtils.js' {
  export function addImage(
    uploadFunc: () => Promise<Array<{ path: string } | string>>,
    options?: Record<string, unknown>
  ): Promise<unknown>;
  export function addLink(
    options: { link: string; text?: string },
    callback?: () => void
  ): void;
  export function addTopic(
    options: { topic: string; link?: string },
    callback?: () => void
  ): void;
}
