"use client";

import { format } from "date-fns";
import { fr as dateFnsFr } from "date-fns/locale";
import { CalendarIcon } from "lucide-react";
import { useCallback, useState } from "react";
import { fr as dayPickerFr } from "react-day-picker/locale";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

interface DatePickerProps {
  "aria-invalid"?: boolean;
  className?: string;
  date?: Date;
  disabled?: boolean;
  disabledDates?: Date[];
  id?: string;
  maxDate?: Date;
  minDate?: Date;
  onDateChange?: (date: Date | undefined) => void;
  placeholder?: string;
  popoverClassName?: string;
}

export function DatePicker({
  date,
  onDateChange,
  placeholder = "Choisir une date",
  className,
  id,
  "aria-invalid": ariaInvalid,
  disabled,
  disabledDates,
  minDate,
  maxDate,
  popoverClassName,
}: DatePickerProps) {
  const [open, setOpen] = useState(false);
  const displayedDate = date
    ? format(date, "EEEE d MMMM yyyy", { locale: dateFnsFr })
    : placeholder;
  const unavailableDates = [
    ...(minDate ? [{ before: minDate }] : []),
    ...(maxDate ? [{ after: maxDate }] : []),
    ...(disabledDates ?? []),
  ];

  const selectDate = useCallback(
    (nextDate: Date | undefined) => {
      onDateChange?.(nextDate);
      if (nextDate) {
        setOpen(false);
      }
    },
    [onDateChange]
  );

  return (
    <Popover onOpenChange={setOpen} open={open}>
      <PopoverTrigger
        render={
          <Button
            aria-invalid={ariaInvalid}
            className={cn(
              "h-10 w-full justify-between px-3 text-left font-normal text-sm data-[empty=true]:text-muted-foreground",
              className
            )}
            data-empty={!date}
            disabled={disabled}
            id={id}
            type="button"
            variant="outline"
          />
        }
      >
        <span className="truncate">{displayedDate}</span>
        <CalendarIcon data-icon="inline-end" />
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className={cn(
          "w-auto max-w-[calc(100vw-2rem)] gap-0 p-0",
          popoverClassName
        )}
      >
        <PopoverHeader className="border-border border-b px-3 py-2">
          <PopoverTitle className="font-display text-base">
            Choisir une date
          </PopoverTitle>
        </PopoverHeader>
        <Calendar
          autoFocus
          className="p-2 [--cell-size:--spacing(9)]"
          defaultMonth={date ?? minDate}
          disabled={unavailableDates}
          endMonth={maxDate}
          locale={dayPickerFr}
          mode="single"
          onSelect={selectDate}
          selected={date}
          showOutsideDays={false}
          startMonth={minDate}
        />
      </PopoverContent>
    </Popover>
  );
}
