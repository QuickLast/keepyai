// Bundled Google Material Symbols Rounded FILL=1. See public/icons/NOTICE-task-icons.txt.
export const taskIconGroups=[
 {title:"Базовые",icons:[["task", "Дело"], ["home", "Дом"], ["flag", "Важное"], ["calendar", "Событие"], ["clock", "Время"], ["shopping", "Покупки"]]},
 {title:"Работа",icons:[["presentation", "Презентация"], ["mail", "Почта"], ["work", "Работа"], ["meeting", "Встреча"], ["call", "Звонок"], ["video", "Видеосвязь"], ["document", "Документ"], ["code", "Код"], ["analytics", "Аналитика"]]},
 {title:"Учёба",icons:[["read", "Чтение"], ["study", "Учёба"], ["write", "Заметки"], ["language", "Языки"], ["lab", "Исследование"]]},
 {title:"Здоровье",icons:[["workout", "Тренировка"], ["run", "Бег"], ["walk", "Прогулка"], ["bike", "Велосипед"], ["health", "Здоровье"], ["sleep", "Сон"]]},
 {title:"Быт",icons:[["food", "Еда"], ["cook", "Готовка"], ["clean", "Уборка"], ["laundry", "Стирка"], ["bill", "Счета"], ["pets", "Питомец"]]},
 {title:"Досуг",icons:[["music", "Музыка"], ["art", "Творчество"], ["movie", "Кино"], ["photo", "Фото"], ["travel", "Поездка"], ["car", "Машина"], ["gift", "Подарок"], ["game", "Игры"]]},
] as const;
export type TaskIcon=(typeof taskIconGroups)[number]['icons'][number][0];
const known=new Set<string>(taskIconGroups.flatMap(group=>group.icons.map(([id])=>id)));
export const isTaskIcon=(value:unknown):value is TaskIcon=>typeof value==='string'&&known.has(value);
