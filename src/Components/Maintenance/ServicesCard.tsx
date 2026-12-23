import { View } from "react-native";
import Button from "../Elements/Button";
import Card from "../Elements/Card";
import IconButton from "../Elements/IconButton";
import SectionHeader from "../Elements/SectionHeader";
import SelectField from "../Elements/SelectField";
import SuggestField from "../Elements/SuggestField";
import TextField from "../Elements/TextField";
import type { ServiceForm } from "../../Hooks/useMaintenanceEditor";
import { FormatCurrency, ParseCurrency } from "../../Lib/Format";
import { Limits } from "../../Lib/Limits";
import { CategoryOptions } from "../../Lib/MaintenanceRules";

type Props = {
    services: ServiceForm[];
    suggestions: { name: string; category: string }[];
    onChange: (index: number, changes: Partial<ServiceForm>) => void;
    onAdd: () => void;
    onRemove: (index: number) => void;
};

/**
 * The services on a record that has several, each with its category and cost, and their total.
 */
const ServicesCard = ({ services, suggestions, onChange, onAdd, onRemove }: Props) => {
    const total = services.reduce((sum, service) => sum + (ParseCurrency(service.cost) || 0), 0);

    return (
        <Card className="gap-3">
            <SectionHeader title="Services" detail={total ? FormatCurrency(total) : undefined} />
            {services.map((service, index) => (
                <View
                    key={index}
                    className="gap-3 border-t border-zinc-200 pt-3 dark:border-zinc-700"
                >
                    <View className="flex-row items-start gap-2">
                        <SuggestField
                            label={`Service ${index + 1}`}
                            value={service.name}
                            onChange={(name) => onChange(index, { name })}
                            onPick={(name) =>
                                onChange(index, {
                                    name,
                                    category:
                                        service.category ||
                                        (suggestions.find((s) => s.name === name)?.category ?? ""),
                                })
                            }
                            suggestions={suggestions.map((s) => s.name)}
                            maxLength={Limits.title}
                            className="flex-1"
                        />
                        <IconButton
                            icon="fa-solid fa-trash"
                            label={`Remove service ${index + 1}`}
                            onPress={() => onRemove(index)}
                            danger
                            className="mt-5 h-12 w-12"
                        />
                    </View>
                    <View className="flex-row gap-3">
                        <SelectField
                            label="Category"
                            value={service.category}
                            options={CategoryOptions(service.category)}
                            onChange={(category) => onChange(index, { category })}
                            className="flex-1"
                        />
                        <TextField
                            label={`Cost ${index + 1}`}
                            value={service.cost}
                            onChange={(cost) => onChange(index, { cost })}
                            inputMode="decimal"
                            placeholder="0.00"
                            className="flex-1"
                        />
                    </View>
                </View>
            ))}
            {services.length < Limits.services && (
                <Button
                    text="Add service"
                    icon="fa-solid fa-plus"
                    onClick={onAdd}
                    className="bg-zinc-600 dark:bg-zinc-600"
                />
            )}
        </Card>
    );
};

export default ServicesCard;
