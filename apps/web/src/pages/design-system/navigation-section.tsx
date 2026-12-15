import { SignOutIcon } from '@phosphor-icons/react/dist/csr/SignOut'
import { Avatar, AvatarFallback, AvatarGroup } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Meter } from '@/components/ui/meter'
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Section, Specimen } from './section.tsx'

export function NavigationSection() {
  return (
    <Section title="Navigation" description="Avatars, menus, sheets, tabs and meters.">
      <div className="flex flex-col gap-6">
        <Specimen label="Avatar sizes">
          <div className="flex items-center gap-3">
            <Avatar size="sm">
              <AvatarFallback>AO</AvatarFallback>
            </Avatar>
            <Avatar>
              <AvatarFallback>AO</AvatarFallback>
            </Avatar>
            <Avatar size="lg">
              <AvatarFallback>AO</AvatarFallback>
            </Avatar>
            <Avatar size="xl">
              <AvatarFallback>AO</AvatarFallback>
            </Avatar>
          </div>
        </Specimen>
        <Specimen label='Avatar tone: a recap cast by position, tone="secondary", "primary", "brand" (one only), then "card"; AvatarGroup overlaps them'>
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <Avatar>
                <AvatarFallback tone="secondary">M</AvatarFallback>
              </Avatar>
              <Avatar>
                <AvatarFallback tone="primary">C</AvatarFallback>
              </Avatar>
              <Avatar>
                <AvatarFallback tone="brand">D</AvatarFallback>
              </Avatar>
              <Avatar>
                <AvatarFallback tone="card">A</AvatarFallback>
              </Avatar>
            </div>
            <AvatarGroup>
              {(['secondary', 'primary', 'brand', 'card'] as const).map((tone, index) => (
                <Avatar key={tone} size="sm">
                  <AvatarFallback tone={tone}>{'MCDA'[index]}</AvatarFallback>
                </Avatar>
              ))}
            </AvatarGroup>
          </div>
        </Specimen>
        <Specimen label="Dropdown menu and sheet">
          <div className="flex flex-wrap items-center gap-3">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button>Open menu</Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuLabel>
                  <span className="text-ui-strong">Ada Obi</span>
                  <span className="text-small text-muted-foreground">ada@example.com</span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem>
                  <SignOutIcon aria-hidden="true" />
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Sheet>
              <SheetTrigger asChild>
                <Button>Open sheet</Button>
              </SheetTrigger>
              <SheetContent className="gap-1 p-4">
                <SheetTitle>Menu</SheetTitle>
                <SheetDescription>On phones a menu or picker opens here.</SheetDescription>
              </SheetContent>
            </Sheet>
          </div>
        </Specimen>
        <Specimen label='Tabs, filled across the width as on phones, and variant="pill" for the Chats tab filters'>
          <div className="flex flex-col gap-3">
            <Tabs defaultValue="reading">
              <TabsList aria-label="Example">
                <TabsTrigger value="reading">Reading</TabsTrigger>
                <TabsTrigger value="finished">Finished</TabsTrigger>
                <TabsTrigger value="all">All</TabsTrigger>
              </TabsList>
            </Tabs>
            <Tabs defaultValue="reading" className="max-w-sm">
              <TabsList fill aria-label="Example filled">
                <TabsTrigger value="reading">Reading</TabsTrigger>
                <TabsTrigger value="finished">Finished</TabsTrigger>
              </TabsList>
            </Tabs>
            <Tabs defaultValue="all" className="max-w-md">
              <TabsList variant="pill" aria-label="Filter chats by book">
                <TabsTrigger value="all">All</TabsTrigger>
                <TabsTrigger value="duchess">The Duchess Affair</TabsTrigger>
                <TabsTrigger value="fires">Small Fires</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        </Specimen>
        <Specimen label="Meters: soft track, line track (on a sheet)">
          <div className="flex max-w-60 flex-col gap-3">
            <Meter min={0} max={10} value={4} aria-label="Chapters read" />
            <Meter track="line" min={0} max={100} value={79} aria-label="Progress" />
          </div>
        </Specimen>
      </div>
    </Section>
  )
}
