import {
  type ComponentProps,
  createContext,
  type RefObject,
  useContext,
  useRef,
} from "react";

type PortalContainerRef = RefObject<HTMLDivElement | null>;

const PortalContainerContext = createContext<PortalContainerRef | undefined>(
  undefined
);

function PortalScope({
  children,
  ...props
}: Omit<ComponentProps<"div">, "ref">) {
  const containerRef = useRef<HTMLDivElement>(null);

  return (
    <PortalContainerContext.Provider value={containerRef}>
      <div ref={containerRef} {...props}>
        {children}
      </div>
    </PortalContainerContext.Provider>
  );
}

function usePortalContainer() {
  return useContext(PortalContainerContext);
}

export { PortalScope, usePortalContainer };
