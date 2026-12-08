export interface Category {
    id: string;
    name: string;
    /** null if it's a root category */
    parentId: string | null;
    /** IDs of all ancestor categories, ordered from root to immediate parent */
    ancestors: string[];
}

/**
 * ex:

{ "id": "c-3c","name": "3C 家電","parentId": null, "ancestors": [] }
{ "id": "c-av","name": "影音設備", "parentId": "c-3c", "ancestors": ["c-3c"] }
{ "id": "c-earphone", "name": "耳機", "parentId": "c-av", "ancestors": ["c-3c", "c-av"] }

*/
