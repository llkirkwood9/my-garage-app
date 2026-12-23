import type { Expense } from "../Models/Expense";
import { CallDb, Rejected } from "../Lib/CallDb";
import { DB, NowStamp } from "../Lib/Database";
import { ValidateExpense } from "../Lib/ExpenseRules";

type ExpenseRow = {
    Id: number;
    VehicleId: number;
    Category: string;
    Title: string;
    ExpenseDate: string;
    CostCents: number;
    RepeatMonths: number | null;
    EndDate: string | null;
    CreatedAt: string;
};

/**
 * Maps a row to the model.
 * @param row The row.
 * @returns The expense.
 */
const ToExpense = (row: ExpenseRow): Expense => ({
    id: row.Id,
    vehicleId: row.VehicleId,
    category: row.Category,
    title: row.Title,
    expenseDate: row.ExpenseDate,
    costCents: row.CostCents,
    repeatMonths: row.RepeatMonths,
    endDate: row.EndDate,
    createdAt: row.CreatedAt,
});

//*** GET METHODS ***//

/**
 * A vehicle's other expenses, newest first.
 * @param vehicleId The vehicle.
 * @returns The expenses; empty on failure.
 */
export const GetExpenses = async (vehicleId: number): Promise<Expense[]> =>
    CallDb(
        async () =>
            (
                await DB().getAllAsync<ExpenseRow>(
                    "SELECT * FROM Expenses WHERE VehicleId = ? ORDER BY ExpenseDate DESC, Id DESC",
                    [vehicleId]
                )
            ).map(ToExpense),
        [],
        "The expenses couldn't be loaded."
    );

//*** PUT METHODS ***//

/**
 * Adds or updates an expense.
 * @param expense The expense; no id adds it.
 * @returns True when it was saved.
 */
export const SaveExpense = async (expense: Expense): Promise<boolean> => {
    if (!expense.vehicleId) return false;
    if (Rejected(ValidateExpense(expense))) return false;
    return CallDb(async () => {
        const values = [
            expense.category!,
            expense.title?.trim() ?? "",
            expense.expenseDate!,
            expense.costCents!,
            expense.repeatMonths ?? null,
            expense.repeatMonths ? (expense.endDate ?? null) : null,
        ];
        if (expense.id)
            await DB().runAsync(
                `UPDATE Expenses SET Category = ?, Title = ?, ExpenseDate = ?, CostCents = ?, RepeatMonths = ?, EndDate = ?
                 WHERE Id = ?`,
                [...values, expense.id]
            );
        else
            await DB().runAsync(
                `INSERT INTO Expenses (Category, Title, ExpenseDate, CostCents, RepeatMonths, EndDate, VehicleId, CreatedAt)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                [...values, expense.vehicleId!, NowStamp()]
            );
        return true;
    }, false);
};

//*** DELETE METHODS ***//

/**
 * Deletes an expense, with every time it repeated.
 * @param id The expense.
 * @returns True when it was deleted.
 */
export const DeleteExpense = async (id: number): Promise<boolean> =>
    CallDb(async () => {
        await DB().runAsync("DELETE FROM Expenses WHERE Id = ?", [id]);
        return true;
    }, false);
