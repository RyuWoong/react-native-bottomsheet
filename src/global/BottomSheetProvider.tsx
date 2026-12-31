import {
  createContext,
  useContext,
  useLayoutEffect,
  useState,
  useSyncExternalStore,
  type ReactElement,
  type ReactNode,
} from 'react';
import type { OpenOptions } from '../index';
import { BottomSheet, type BottomSheetProps } from '../sheet/BottomSheet';
import { useBottomSheet } from '../sheet/useBottomSheet';
import { BottomSheetStack } from '../stack/BottomSheetStack';
import {
  GlobalOpenContext,
  OptionsContext,
  StylesContext,
  type BottomSheetDefaultOptions,
} from './defaults';

export type GlobalBottomSheetOptions = OpenOptions &
  Omit<BottomSheetProps<unknown>, 'children' | 'controller' | 'mountBehavior'>;
export type GlobalBottomSheet = {
  open<T = void>(
    content: ReactElement,
    options?: GlobalBottomSheetOptions,
  ): Promise<T | undefined>;
};
export type BottomSheetProviderProps = {
  children: ReactNode;
  defaultOptions?: BottomSheetDefaultOptions;
  defaultStyles?: BottomSheetProps<unknown>['styles'];
};

const GlobalContext = createContext<GlobalBottomSheet | null>(null);
const providers = new Set<GlobalBottomSheet>();
const missingProvider =
  'Global bottom sheets require a mounted BottomSheetProvider.';

export const bottomSheet: GlobalBottomSheet = {
  open<T>(content: ReactElement, options?: GlobalBottomSheetOptions) {
    const host = Array.from(providers).at(-1);
    if (!host) return Promise.reject(new Error(missingProvider));
    return host.open<T>(content, options);
  },
};

export function useGlobalBottomSheet(): GlobalBottomSheet {
  const host = useContext(GlobalContext);
  if (!host) throw new Error(missingProvider);
  return host;
}

type Request = {
  id: number;
  content: ReactElement;
  options: GlobalBottomSheetOptions;
  finish(value?: unknown): void;
};

function createHost() {
  let nextId = 0;
  let requests: Request[] = [];
  const listeners = new Set<() => void>();
  let detached = false;
  function publish(next: Request[]) {
    requests = next;
    for (const listener of listeners) listener();
  }
  const api: GlobalBottomSheet = {
    open<T>(content: ReactElement, options: GlobalBottomSheetOptions = {}) {
      if (detached) return Promise.reject(new Error(missingProvider));
      return new Promise<T | undefined>((resolve) => {
        const request: Request = {
          id: nextId++,
          content,
          options,
          finish(value) {
            if (!requests.includes(request)) return;
            publish(requests.filter((item) => item !== request));
            resolve(value as T | undefined);
          },
        };
        publish([...requests, request]);
      });
    },
  };
  return {
    api,
    getSnapshot: () => requests,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    mount() {
      detached = false;
      providers.add(api);
      return () => {
        detached = true;
        providers.delete(api);
        // Allow Strict Mode to reconnect before settling even unrendered requests.
        void Promise.resolve().then(() => {
          if (detached) for (const request of requests) request.finish();
        });
      };
    },
  };
}

function GlobalEntry({ request }: { request: Request }) {
  const controller = useBottomSheet<unknown>();
  const { snapIndex, ...props } = request.options;
  useLayoutEffect(() => {
    void controller.open({ snapIndex }).then(request.finish);
  }, [controller, request, snapIndex]);
  return (
    <BottomSheet {...props} controller={controller} mountBehavior="lazy">
      {request.content}
    </BottomSheet>
  );
}

const emptyOptions = {};
export function BottomSheetProvider({
  children,
  defaultOptions = emptyOptions,
  defaultStyles,
}: BottomSheetProviderProps) {
  const [host] = useState(createHost);
  const requests = useSyncExternalStore(
    host.subscribe,
    host.getSnapshot,
    host.getSnapshot,
  );
  useLayoutEffect(() => host.mount(), [host]);
  return (
    <GlobalContext.Provider value={host.api}>
      <OptionsContext.Provider value={defaultOptions}>
        <StylesContext.Provider value={defaultStyles}>
          <GlobalOpenContext.Provider value={requests.length > 0}>
            {children}
          </GlobalOpenContext.Provider>
          {requests.length > 0 && (
            <BottomSheetStack>
              {requests.map((request) => (
                <GlobalEntry key={request.id} request={request} />
              ))}
            </BottomSheetStack>
          )}
        </StylesContext.Provider>
      </OptionsContext.Provider>
    </GlobalContext.Provider>
  );
}
