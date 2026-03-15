import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import type { RootState } from "../../app/store";
import type { Priority } from "../../types/task";

interface TasksUIState {
  isModalOpen: boolean;
  selectedTaskId: string | null;
  activeFilter: Priority | "All";
}

const initialState: TasksUIState = {
  isModalOpen: false,
  selectedTaskId: null,
  activeFilter: "All",
};

const tasksSlice = createSlice({
  name: "tasks",
  initialState,
  reducers: {
    openModal(state) {
      state.isModalOpen = true;
    },
    closeModal(state) {
      state.isModalOpen = false;
      state.selectedTaskId = null;
    },
    setSelectedTaskId(state, action: PayloadAction<string | null>) {
      state.selectedTaskId = action.payload;
    },
    setActiveFilter(state, action: PayloadAction<Priority | "All">) {
      state.activeFilter = action.payload;
    },
  },
});

export const { openModal, closeModal, setSelectedTaskId, setActiveFilter } =
  tasksSlice.actions;

export const selectIsModalOpen = (state: RootState) => state.tasks.isModalOpen;
export const selectSelectedTaskId = (state: RootState) =>
  state.tasks.selectedTaskId;
export const selectActiveFilter = (state: RootState) => state.tasks.activeFilter;

export default tasksSlice.reducer;
