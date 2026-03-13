\# Smart Campus Navigator



\## Overview



Smart Campus Navigator is a web-based navigation system designed to help students, visitors, and staff easily locate buildings, departments, classrooms, laboratories, and offices within a college or university campus.



Large campuses often have complex layouts where departments shift locations, buildings are renamed, or classrooms are difficult to find. This application solves that problem by providing an \*\*interactive map, smart search functionality, and shortest-path navigation\*\* to any location inside the campus.



The system also includes an \*\*admin dashboard\*\* that allows administrators to manage campus data such as buildings, departments, floors, and rooms to ensure the navigation system always stays up to date.



---



\## Problem Statement



Campus navigation is a common challenge in universities with large infrastructure. Many users struggle to locate classrooms, laboratories, and departments because:



\* Buildings may contain multiple floors and rooms.

\* Departments sometimes relocate to different buildings.

\* Static maps become outdated quickly.

\* Visitors and new students are unfamiliar with campus layouts.



Smart Campus Navigator aims to simplify campus navigation using a \*\*modern web application with real-time data management and route guidance\*\*.



---



\## Objectives



\* Simplify campus navigation for students and visitors.

\* Provide an interactive map for campus exploration.

\* Enable search for buildings, departments, classrooms, and labs.

\* Provide shortest-path navigation between locations.

\* Allow administrators to manage campus data efficiently.



---



\## Key Features



\### Interactive Campus Map



Displays campus buildings and allows users to zoom, pan, and explore locations.



\### Smart Search



Users can search for:



\* Buildings

\* Departments

\* Classrooms

\* Laboratories

\* Staff rooms



\### Department-Based Navigation



Users can select a department and view available locations such as:



\* Classrooms

\* Laboratories

\* Staff rooms

\* Offices



\### Step-by-Step Navigation



The system calculates the \*\*shortest path\*\* and provides instructions such as:



\* Walk straight for a distance

\* Turn left or right

\* Move to another floor

\* Arrive at the destination



\### Admin Panel



Administrators can:



\* Add campuses

\* Add buildings

\* Add departments

\* Add floors

\* Add rooms or laboratories

\* Update or modify location details



---



\## Technology Stack



\### Frontend



\* React.js

\* Tailwind CSS

\* Leaflet.js (for interactive maps)



\### Backend



\* Firebase Cloud Functions



\### Database



\* Firebase Firestore



\### Authentication



\* Firebase Authentication



\### Development Environment



\* Antigravity IDE



---



\## System Architecture



The system follows a modular architecture consisting of:



Frontend Layer

Handles user interface, maps, and navigation display.



Backend Layer

Processes requests, performs route calculations, and communicates with the database.



Database Layer

Stores campus information including buildings, departments, floors, and rooms.



Admin Management Layer

Allows administrators to update campus data through a dashboard.



---



\## Database Structure



The application uses \*\*Firebase Firestore\*\* to manage campus data.



\### Campuses



Stores campus information.



Fields:



\* campusId

\* campusName

\* city

\* coordinates



\### Buildings



Stores building details.



Fields:



\* buildingId

\* campusId

\* buildingName

\* latitude

\* longitude

\* numberOfFloors



\### Floors



Stores floor information.



Fields:



\* floorId

\* buildingId

\* floorNumber



\### Departments



Stores department information.



Fields:



\* departmentId

\* buildingId

\* departmentName



\### Rooms



Stores room details.



Fields:



\* roomId

\* buildingId

\* floorId

\* roomNumber

\* roomType

\* departmentId



Room types include:



\* Classroom

\* Laboratory

\* Staff Room

\* Office



---



\## Navigation System



The navigation system uses graph-based algorithms such as:



\* Dijkstra Algorithm

\* A\* Pathfinding Algorithm



Nodes represent:



\* entrances

\* corridors

\* stairs

\* elevators

\* rooms



Edges represent the distance between nodes.



The algorithm calculates the shortest route between two locations.



---



\## User Flow



1\. User opens the Smart Campus Navigator web application.

2\. User searches for a building, department, or room.

3\. System displays matching results.

4\. User selects the desired location.

5\. The system shows building details and floor information.

6\. Navigation instructions and route are displayed on the map.



---



\## Admin Workflow



1\. Admin logs into the dashboard.

2\. Admin adds campus information.

3\. Admin adds buildings and floors.

4\. Admin assigns departments to buildings.

5\. Admin adds rooms and laboratories.

6\. Updated information becomes available to users instantly.



---



\## Installation



Clone the repository



```

git clone https://github.com/yourusername/smart-campus-navigator.git

```



Navigate to the project directory



```

cd smart-campus-navigator

```



Install dependencies



```

npm install

```



Start the development server



```

npm start

```



---



\## Future Enhancements



\* Indoor navigation using augmented reality

\* Voice-guided navigation

\* Accessibility features for visually impaired users

\* Integration with campus transport systems

\* Offline navigation support



---



\## Testing Strategy



Testing includes:



\* Search functionality testing

\* Route calculation testing

\* User interface testing

\* Admin dashboard testing



Key metrics:



\* Navigation accuracy

\* Response time

\* User satisfaction



---



\## Security and Privacy



The application ensures secure access through:



\* Firebase authentication

\* Role-based access control

\* Encrypted connections (HTTPS)



User location tracking is optional and requires user permission.



---



\## Expected Impact



Smart Campus Navigator improves campus accessibility and reduces confusion by providing a reliable and user-friendly navigation system. It enhances the campus experience for students, visitors, and staff by making location discovery fast and intuitive.



---



\## Contributors



Project developed as part of a hackathon initiative to improve campus navigation and infrastructure accessibility.



---



\## License



This project is intended for educational and research purposes.



