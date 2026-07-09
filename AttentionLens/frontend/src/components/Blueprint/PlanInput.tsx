// src/components/Blueprint/PlanInput.tsx
// Task creation form for the Blueprint page. Zero logic — only renders.
import React, { useState } from "react";
import { Plus } from "lucide-react";
import "./Blueprint.css";

interface PlanInputProps {
  onAddTask: (name: string, targetMinutes: number) => void;
}

export const PlanInput: React.FC<PlanInputProps> = ({ onAddTask }) => {
  const [taskName, setTaskName] = useState("");
  const [taskHours, setTaskHours] = useState("");

  const handleAdd = () => {
    const name = taskName.trim();
    const hours = parseFloat(taskHours);
    if (!name || isNaN(hours) || hours <= 0) return;
    onAddTask(name, Math.round(hours * 60));
    setTaskName("");
    setTaskHours("");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") handleAdd();
  };

  return (
    <div className="bp-plan-input">
      <div className="bp-input-group">
        <input
          type="text"
          className="bp-name-input"
          placeholder="What are you working on?"
          value={taskName}
          onChange={(e) => setTaskName(e.target.value)}
          onKeyDown={handleKeyDown}
        />
        <div className="bp-hours-wrapper">
          <input
            type="number"
            className="bp-hours-input"
            placeholder="Hrs"
            min="0.25"
            step="0.25"
            value={taskHours}
            onChange={(e) => setTaskHours(e.target.value)}
            onKeyDown={handleKeyDown}
          />
          <span className="bp-hours-suffix">h</span>
        </div>
      </div>
      <button
        className="bp-add-btn"
        onClick={handleAdd}
        disabled={!taskName.trim() || !taskHours}
      >
        <Plus size={16} />
      </button>
    </div>
  );
};
