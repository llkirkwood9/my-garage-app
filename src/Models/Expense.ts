/** A cost that isn't maintenance or fuel, once or repeating. */
export type Expense = {
    id?: number;
    vehicleId?: number;
    category?: string;
    /** What it was for, when the category isn't enough. */
    title?: string;
    /** The day it was paid, or first paid, yyyy-mm-dd. */
    expenseDate?: string;
    /** What it costs each time, in cents. */
    costCents?: number | null;
    /** Months between payments; null when it was paid once. */
    repeatMonths?: number | null;
    /** The last day it can repeat, yyyy-mm-dd; null while it goes on. */
    endDate?: string | null;
    createdAt?: string;
};
