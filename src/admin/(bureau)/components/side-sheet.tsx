import { XIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "../../../components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "../../../components/ui/sheet";

/**
 * The panel a dish is edited in, over the whole screen of a phone. A click
 * beside it does not close it: what was typed would be lost.
 */
export const SideSheet = ({
  children,
  description,
  onOpenChange,
  open,
  title,
}: {
  children: ReactNode;
  description: string;
  onOpenChange: (open: boolean) => void;
  open: boolean;
  title: string;
}) => (
  <Sheet disablePointerDismissal onOpenChange={onOpenChange} open={open}>
    <SheetContent
      className="gap-0 data-[side=right]:w-full data-[side=right]:sm:max-w-md"
      showCloseButton={false}
    >
      <SheetHeader className="border-b pr-12">
        <SheetTitle className="text-xl font-semibold">{title}</SheetTitle>
        <SheetDescription>{description}</SheetDescription>
        <SheetClose
          render={
            <Button
              aria-label="Fermer"
              className="absolute top-3 right-3"
              size="icon"
              variant="ghost"
            />
          }
        >
          <XIcon />
        </SheetClose>
      </SheetHeader>
      {children}
    </SheetContent>
  </Sheet>
);
