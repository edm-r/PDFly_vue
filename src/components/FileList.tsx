import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import type { DragEndEvent } from '@dnd-kit/core'
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
  arrayMove,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical, X, FileText } from 'lucide-react'
import type { InputFile } from '../types'

interface SortableItemProps {
  file: InputFile
  onRemove: (id: string) => void
}

function SortableItem({ file, onRemove }: SortableItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: file.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 10 : undefined,
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={[
        'flex items-center gap-3 bg-white rounded-lg border px-3 py-2.5 shadow-sm',
        isDragging ? 'border-blue-400 shadow-md opacity-90' : 'border-slate-200',
      ].join(' ')}
    >
      <button
        {...attributes}
        {...listeners}
        className="shrink-0 cursor-grab active:cursor-grabbing text-slate-300 hover:text-slate-500 touch-none"
      >
        <GripVertical size={16} />
      </button>

      {file.thumbnail_url ? (
        <img
          src={file.thumbnail_url}
          alt=""
          className="w-8 h-10 object-cover rounded border border-slate-100 shrink-0"
        />
      ) : (
        <div className="w-8 h-10 flex items-center justify-center bg-slate-50 rounded border border-slate-100 shrink-0">
          <FileText size={14} className="text-slate-300" />
        </div>
      )}

      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-slate-800 truncate">
          {file.original_filename}
        </p>
        {file.page_count != null && (
          <p className="text-xs text-slate-400">
            {file.page_count} page{file.page_count > 1 ? 's' : ''}
          </p>
        )}
      </div>

      <button
        onClick={() => onRemove(file.id)}
        className="shrink-0 p-1 rounded text-slate-300 hover:text-red-500 hover:bg-red-50 transition-colors"
      >
        <X size={14} />
      </button>
    </div>
  )
}

interface Props {
  files: InputFile[]
  onChange: (files: InputFile[]) => void
  onRemove: (id: string) => void
}

export default function FileList({ files, onChange, onRemove }: Props) {
  const sensors = useSensors(useSensor(PointerSensor))

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    if (over && active.id !== over.id) {
      const oldIndex = files.findIndex((f) => f.id === active.id)
      const newIndex = files.findIndex((f) => f.id === over.id)
      onChange(arrayMove(files, oldIndex, newIndex))
    }
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
    >
      <SortableContext
        items={files.map((f) => f.id)}
        strategy={verticalListSortingStrategy}
      >
        <div className="flex flex-col gap-2">
          {files.map((f) => (
            <SortableItem key={f.id} file={f} onRemove={onRemove} />
          ))}
        </div>
      </SortableContext>
    </DndContext>
  )
}
