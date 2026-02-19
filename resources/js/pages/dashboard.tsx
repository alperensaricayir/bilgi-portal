import { Head } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { dashboard } from '@/routes';
import { type BreadcrumbItem } from '@/types';

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Dashboard',
        href: dashboard().url,
    },
];

export default function Dashboard() {
    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Dashboard" />
            <div className="flex h-full flex-1 flex-col gap-4 overflow-x-auto rounded-xl p-4">
                <div className="grid auto-rows-min gap-4 md:grid-cols-3">
                    <a href="/contents/create" className="group relative aspect-video overflow-hidden rounded-xl border border-sidebar-border/70 dark:border-sidebar-border hover:border-primary transition-colors flex flex-col items-center justify-center bg-sidebar/5">
                        <div className="text-lg font-semibold mb-2">Upload Content</div>
                        <p className="text-sm text-neutral-500 text-center px-4">Share videos or documents with the portal.</p>
                    </a>
                    <a href="/categories" className="group relative aspect-video overflow-hidden rounded-xl border border-sidebar-border/70 dark:border-sidebar-border hover:border-primary transition-colors flex flex-col items-center justify-center bg-sidebar/5">
                        <div className="text-lg font-semibold mb-2">Manage Categories</div>
                        <p className="text-sm text-neutral-500 text-center px-4">Organize content structure.</p>
                    </a>
                    <a href="/contents" className="group relative aspect-video overflow-hidden rounded-xl border border-sidebar-border/70 dark:border-sidebar-border hover:border-primary transition-colors flex flex-col items-center justify-center bg-sidebar/5">
                        <div className="text-lg font-semibold mb-2">Browse All</div>
                        <p className="text-sm text-neutral-500 text-center px-4">View available videos and files.</p>
                    </a>
                </div>
                <div className="relative min-h-[50vh] flex-1 overflow-hidden rounded-xl border border-sidebar-border/70 md:min-h-min dark:border-sidebar-border p-8">
                    <h2 className="text-2xl font-bold mb-4">Welcome to BilgiPort</h2>
                    <p className="max-w-2xl text-muted-foreground">
                        This is your central knowledge portal. You can upload training videos, share important documents, and manage access rights.
                        Start by browsing the categories or uploading new content above.
                    </p>
                </div>
            </div>
        </AppLayout>
    );
}
