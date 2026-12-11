import {
  Bolt,
  BookOpen,
  Bot,
  Frame,
  LifeBuoy,
  Map,
  PieChart,
  Send,
  Settings2,
  SquareTerminal,
  Home,
  LayoutDashboard,
  Globe,
  Server,
  SquareUser,
  History,
  ListVideo,
  Clock,
  ThumbsUp,
  Download,
  Music,
  Rocket,
  Newspaper,
  SportShoe,
  BadgeCheck,
  LogIn,
  KeySquare,
  Film,
  Clapperboard,
  Baby,
  Library,
  LayoutGrid,
} from "@gorth-com/primitive/cores/lucide";
import { secondary, serviceSettingsNavigation, tertiary } from "@/utils/settings-navigation";
import type { User } from "@/modules/utils/interface"

export const mainPublicPrefixes = [
  "/feed/video",
  "/feed/series",
  "/feed/movie",
  "/feed/short",
  "/feed/kid",
  "/video",
  "/short",
  "/demo",
  "/explore",
  "/channel",
  "/search",
] as const

export const canvasPublicPrefixes = ["/watch", "/info"] as const

export const publicPrefixes = [
  ...mainPublicPrefixes,
  ...canvasPublicPrefixes,
] as const

export const appGlobal = {
  name: "GorBox",
  description: "Design by Japtor Gorthenburg",
  title: "GorBox",
  address: "208 Main St, Hai Bà Trưng, Hà Nội, Việt Nam",
  times: "06:00 - 22:00 (Hằng ngày)",
  opening: "06:00 - 22:00 (GMT+7) (Thứ Hai - Chủ Nhật)",
  phone: "(+84) 123 456 789",
  hotline: "(028) 1876 5439",
  email: "info@gorth.org",
  website: "www.gorth.org",
  currency: "VND",
  locales: "vi-VN",
  zalo: "https://zalo.me/0123456789",
  facebook: "https://www.facebook.com/gorth.org",
  instagram: "https://www.instagram.com/gorth.org",
  twitter: "https://www.twitter.com/gorth.org",
  youtube: "https://www.youtube.com/gorth.org",
  github: "https://www.github.com/gorth.org",
  twitch: "https://www.twitch.tv/gorth.org",
  copyright:
    "Copyright © &copy; 2020 - " +
    new Date().getFullYear() +
    " Gorth Inc. All rights reserved.",
  pro:
    "Bản quyền © Gorth Inc. 2020 - " +
    new Date().getFullYear() +
    " Bảo lưu mọi quyền.",
  copyleft:
    "Copyright © 2020 - " +
    new Date().getFullYear() +
    " Waddles Corp. Powered by Gorth Inc.",
  noob:
    "Bản quyền © Waddles Corp. 2020 - " +
    new Date().getFullYear() +
    " Cung cấp bởi Gorth Inc.",
}

export const visitor: User = {
  name: "Visitor",
  email: "visitor@gorth.org",
  avatar: "",
  username: null,
}


export const navShortcut = [
  {
    title: "Home",
    url: "/",
    icon: Home,
    description: "Featured movies, series and videos",
  },
  {
    title: "Series",
    url: "/feed/series",
    icon: ListVideo,
    description: "Binge-worthy episodic stories",
  },
  {
    title: "Movies",
    url: "/feed/movie",
    icon: Film,
    description: "Feature films for every mood",
  },
  {
    title: "Videos",
    url: "/feed/video",
    icon: Clapperboard,
    description: "Videos from Gorth creators",
  },
  {
    title: "Shorts",
    url: "/feed/short",
    icon: Clock,
    description: "Short stories and quick entertainment",
  },
  {
    title: "Kids",
    url: "/feed/kid",
    icon: Baby,
    description: "Safe entertainment for kids and families",
  },
  {
    title: "Catalog",
    url: "/catalog",
    icon: LayoutGrid,
    description: "Browse every available category",
  },
]

export const navSignal = [
  {
    title: "Sign In",
    url: "/sign-in",
    icon: LogIn,
  },
  {
    title: "Sign Up",
    url: "/sign-up",
    icon: KeySquare,
  },
]

export const mainSidebar = {
  user: visitor,
  route: "/",
  role: "main",
  brand: {
    name: appGlobal.name,
    logo: "/brand/sidebar.svg",
  },
  // teams: [
  //   {
  //     name: "Gorth Inc.",
  //     logo: GalleryVerticalEnd,
  //     plan: "Enterprise",
  //   },
  //   {
  //     name: "Goraria Corp.",
  //     logo: AudioWaveform,
  //     plan: "Startup",
  //   },
  //   {
  //     name: "Waddles Corp.",
  //     logo: Command,
  //     plan: "Free",
  //   },
  // ],
  navMain: [
    {
      title: "Home",
      url: "/feed/video",
      icon: Home,
      isActive: true,
    },
    {
      title: "Shorts",
      url: "/feed/short",
      icon: Clapperboard,
      isActive: true,
    },
    {
      title: "Creator studio",
      url: "/studio",
      icon: SquareUser,
      isActive: true,
    },
    {
      title: "History",
      url: "/feed/history",
      icon: History,
      isActive: true,
      items: [
        {
          title: "General",
          url: "/feed/history",
        },
        {
          title: "Team",
          url: "#",
        },
        {
          title: "Billing",
          url: "#",
        },
        {
          title: "Limits",
          url: "#",
        },
      ],
    },
    {
      title: "Playlists",
      url: "/feed/playlists",
      icon: ListVideo,
      isActive: true,
    },
    {
      title: "Watch later",
      url: "/playlist?list=save",
      icon: Clock,
      isActive: true,
    },
    {
      title: "Liked videos",
      url: "/playlist?list=like",
      icon: ThumbsUp,
      isActive: true,
    },
    {
      title: "Downloads",
      url: "/feed/download",
      icon: Download,
      isActive: true,
    },
  ],
  navSecondary: [
    {
      title: "Your videos",
      url: "/studio",
      icon: SquareUser,
      isActive: true,
    },
    {
      title: "Support",
      url: "#",
      icon: LifeBuoy,
    },
    {
      title: "Feedback",
      url: "#",
      icon: Send,
    },
  ],
  projects: [
    {
      name: "Music",
      url: "/explore/music",
      icon: Music,
    },
    {
      name: "Gaming",
      url: "/explore/gaming",
      icon: Rocket,
    },
    {
      name: "News",
      url: "/explore/news",
      icon: Newspaper,
    },
    {
      name: "Sports",
      url: "/explore/sport",
      icon: SportShoe,
    },
  ],
  navShortcut,
  navDropdown: tertiary,
  navSignal,
}

export const mainFooter = {
  navDropdown: [
    {
      title: "Discover",
      url: "#",
      icon: Clapperboard,
      items: [
        { title: "Featured", url: "/" },
        { title: "Video feed", url: "/feed/video" },
        { title: "Short videos", url: "/feed/short" },
        { title: "Playlists", url: "/playlist" },
      ],
    },
    {
      title: "Categories",
      url: "#",
      icon: Library,
      items: [
        { title: "Series", url: "/feed/series" },
        { title: "Movies", url: "/feed/movie" },
        { title: "Kids & family", url: "/feed/kid" },
        { title: "Full catalog", url: "/#catalog" },
      ],
    },
    {
      title: "Company",
      url: "#",
      icon: SquareUser,
      items: [
        { title: "About Gorth", url: "#" },
        { title: "Creators", url: "/feed/video" },
        { title: "Help center", url: "#" },
        { title: "Contact", url: "#" },
      ],
    },
    {
      title: "Legal",
      url: "#",
      icon: BadgeCheck,
      items: [
        { title: "Terms of service", url: "#" },
        { title: "Privacy policy", url: "#" },
        { title: "Cookie policy", url: "#" },
        { title: "Content policy", url: "#" },
      ],
    },
  ],
}

export const dashboardSidebar = {
  brand: { name: appGlobal.name, logo: "/brand/sidebar.svg" },
  navSecondary: secondary,
  navDropdown: tertiary,
  navSignal: [],
  projects: [],
};

export const roleSidebars = {
  user: { ...dashboardSidebar, navMain: [{ title: "Dashboard", url: "/user", icon: LayoutDashboard }] },
  vice: { ...dashboardSidebar, navMain: [{ title: "Dashboard", url: "/vice", icon: LayoutDashboard }] },
};

export const adminSidebar = {
  ...dashboardSidebar,
  navMain: [
    { title: "Administration", url: "/admin", icon: LayoutDashboard },
    { title: "External origins", url: "/admin/external-origin", icon: Globe },
    { title: "Services", url: "/admin/service", icon: Server },
  ],
};

export const accountSidebar = {
  ...dashboardSidebar,
  navMain: [
    {
      title: "Home",
      url: "/",
      icon: Home,
      isActive: true,
    },
    {
      title: "Playground",
      url: "#",
      icon: SquareTerminal,
      isActive: true,
      items: [
        {
          title: "History",
          url: "/feed/history",
        },
        {
          title: "Starred",
          url: "#",
        },
        {
          title: "Settings",
          url: "#",
        },
      ],
    },
    {
      title: "Models",
      url: "#",
      icon: Bot,
      items: [
        {
          title: "Genesis",
          url: "#",
        },
        {
          title: "Explorer",
          url: "#",
        },
        {
          title: "Quantum",
          url: "#",
        },
      ],
    },
    {
      title: "Documentation",
      url: "#",
      icon: BookOpen,
      items: [
        {
          title: "Introduction",
          url: "#",
        },
        {
          title: "Get Started",
          url: "#",
        },
        {
          title: "Tutorials",
          url: "#",
        },
        {
          title: "Changelog",
          url: "#",
        },
      ],
    },
    {
      title: "Settings",
      url: "#",
      icon: Settings2,
      items: [
        {
          title: "General",
          url: "#",
        },
        {
          title: "Team",
          url: "#",
        },
        {
          title: "Billing",
          url: "#",
        },
        {
          title: "Limits",
          url: "#",
        },
      ],
    },
  ],
  navSecondary: [
    ...secondary,
    {
      title: "Support",
      url: "#",
      icon: LifeBuoy,
    },
    {
      title: "Feedback",
      url: "#",
      icon: Send,
    },
  ],
  projects: [
    {
      name: "Design Engineering",
      url: "#",
      icon: Frame,
    },
    {
      name: "Sales & Marketing",
      url: "#",
      icon: PieChart,
    },
    {
      name: "Setting",
      url: "#",
      icon: Map,
    },
  ],
  navDropdown: tertiary,
  navSignal: [],
}


export const settingsSidebar = {
  ...dashboardSidebar,
  navMain: [{ title: "General", url: "/settings", icon: Bolt }, ...serviceSettingsNavigation],
};
