# The ALEPH Website

### This document provides instructions about the [ALEPH website](https://aleph.fbk.eu/). Please start by reading (at least) the [How to update the website](#how-to-update-the-website) section.

Table of Contents:
- [Good to know](#good-to-know)
  - [How to update the website](#how-to-update-the-website)
  - [How to try the website locally](#how-to-try-the-website-locally)
  - [Use of attachments](#use-of-attachments)
  - [Language](#language)
- [Common operations](#common-operations)
  - [Add a person](#add-a-person)
  - [Remove a person](#remove-a-person)
  - [Add a thesis](#add-a-thesis)
  - [Add a tool](#add-a-tool)
  - [Add a resource](#add-a-resource)
  - [Add a publication](#add-a-publication)
  - [Add a tag](#add-a-tag)
  - [Add a destination](#add-a-destination)
  - [Add a project](#add-a-project)
  - [Add a collaboration](#add-a-collaboration)
  - [Add a dissemination](#add-a-dissemination)
  - [Add teaching](#add-teaching)
  - [Add a complementary material](#add-a-complementary-material)
- [Special operations](#special-operations)
  - [Add an event](#add-an-event)
  - [Topics linked to the graph in the homepage](#topics-linked-to-the-graph-in-the-homepage)
- [Currently disabled operations](#currently-disabled-operations)
  - [News](#news)
  - [Internship and thesis offers](#internship-and-thesis-offers)
<!-- - [Structure of the website](#structure-of-the-website) -->


# Good to know

### How to update the website

1. Read the instructions you find in the [Common operations](#common-operations) section to understand how to implement your change (e.g., add a new publication, update a project). You may try out your change by following the instructions in the [How to try the website locally](#how-to-try-the-website-locally) section;
2. Create a dedicated issue and make a pull request to the repository. **It is a best practice to avoid pushing changes directly into the main branch**;
3. The Content Managers (`aleph-webmaster@fbk.eu`) will check your modification and merge it into the main branch;
4. The website will automatically update accordingly.

### How to try the website locally

1. clone the repository;
3. install ruby (see sample scripts below)
4. run `bundle install`;
5. run `bundle exec jekyll serve`;
  - if the above command does not work, delete the `gemfile.lock` file, run `rvm install ruby 3.2.2` and again `bundle exec jekyll serve`;
6. open the browser at `http://0.0.0.0:4000/`;

Sample installation script:

- using `snap`, tested in Ubuntu 25.10 and 24.04:

```bash
sudo snap install ruby --channel=3.4/stable --classic
bundle install
bundle exec jekyll serve
```

Ruby version compatibility with gems is a potential source of errors; for instance, [pages-gem](https://github.com/github/pages-gem) v. 232 supports ruby 3.4.x but not 4.0.x. Versions available can be checked via `snap info ruby`.

- using `apt`, tested in Ubuntu 22.04 (you may need to reboot your computer after installing `rvm`):

```bash
sudo apt install software-properties-common ruby-dev ruby-bundler
sudo apt-add-repository -y ppa:rael-gc/rvm
sudo apt-get update
sudo usermod -a -G rvm $USER
source ~/.bashrc
sudo apt-get install rvm
rvm install ruby 3.2.2
bundle install
bundle exec jekyll serve
```

### Use of attachments

Common images can be found in and used from the folder [`assets/images`](./assets/images).

Custom images or attachments should be uploaded in the [`assets/areas`](./assets/areas) folder. Please keep material properly organized (e.g., using subfolders).

### Language

This website is composed of several markdown (`.md`) pages that are automatically compiled and converted to HTML whenever the repository is updated (e.g., with a new commit).

On top of many pages, a YAML preamble (that starts and ends with `---`) defines metadata (e.g., title, layout) as well as custom variables. Each layout requires specific variables, while others may be optionally assigned.

Only plaintext is allowed inside YAML preambles, while common markdown or HTML tags can be used outside.



# Common operations

> **Important**: anything you create a reference to in the website (i.e., collaborations, complementary material, events, people, projects, tools, tags) need to exist already. For instance, it is not possible to create a new project referring to a person that does not exist in [`_data/people.yml`](./_data/people.yml). Similarly, it is not possible to create a new publication whose venue (e.g., conference) does not exist in [`_data/destinations.yml`](./_data/destinations.yml).

### Add a person
You can add a person (e.g., new member or student) in the [`_data/people.yml`](./_data/people.yml) file:
1. check whether the person (and the correct affiliation) is already listed;
2. if the person is already listed but with a former affiliation, please do not update the existent entry, as this would cause every page referring to the entry to update accordingly. Instead, add a new entry with a different ID;
3. if the person is not listed, ask the person's consent to appear on the website (e.g., via email). If given the consent, add the person using the template you find at the top of the [`_data/people.yml`](./_data/people.yml) file;
4. concerning the image:
  * employees can allow for adding an image in the [`assets/areas/people`](./assets/areas/people) folder (the name of the image should be the ID of the person in [`_data/people.yml`](./_data/people.yml));
  * interns, thesis students, and junior students may have an image only through the `usernameFBK` field. Do not add any image to [`assets/areas/people`](./assets/areas/people).

Members are asked to add a personal page [`_people`](./_people/) following the [**template**](./_people/_template.md) and naming it accordingly — the bio is optional. Currently, **the personal page is not available for interns, thesis students, and junior students.**

Finally, modify the [`_data/members.yml`](./_data/members.yml) file to add the new person to the `people` page of the website.

### Remove a person
You can remove a person (e.g., former member or student):
1. move the person from `current` to `former` in the [`_data/members.yml`](./_data/members.yml) file;
2. remove all details - except id, name, and surname - from the entry of the person in the [`_data/people.yml`](./_data/people.yml) file;
3. delete the image of the person from the [`assets/areas/people`](./assets/areas/people) folder (if present);
4. delete the personal page of the person from [`_people`](./_people/).

### Add a thesis
You can add a thesis in the [`_data/theses.yml`](./_data/theses.yml) file using the template you find at the top of the file.

### Add a tool

1. Create a new file in [`_tools`](./_tools/).
2. Add a new entry in [`_data/tools.yml`](./_data/tools.yml).
3. Add the tool's `id` to any related [`_projects/`](./_projects/).

### Add a wiki page or companion material

The unit maintains websites and documents alongside its research, listed on two pages that share one layout ([`_layouts/list-resources.html`](./_layouts/list-resources.html)):

- [Wiki](https://aleph.fbk.eu/wiki/) ([`resources/wiki.md`](./resources/wiki.md)): knowledge bases, guides and explainers that stand on their own;
- [Companion Materials](https://aleph.fbk.eu/companion/) ([`resources/companion.md`](./resources/companion.md)): material that accompanies a specific paper (appendices, tables, datasets, atlases).

Something that is both, such as a knowledge base written with a paper, goes in the Wiki.

Software and applications go on the Tools page instead (see above). Each website is usually its own repository published with GitHub Pages under `aleph.fbk.eu/<repository>/`; material for a single paper can also be a page in [`_complementary`](./_complementary/).

1. Add a new entry in [`_data/resources.yml`](./_data/resources.yml): `id`, `section` (`wiki` or `companion`), `name`, `nameAddon`, an optional `description`, a `logo` (an icon from `/assets/svg/material-design-icons/icons.svg#<icon id>` or an image path), the `url` the card opens and, optionally, `urlCode` for the repository. For a site that is not online yet, leave out `url` (the card is then not a link) and add `badge: Coming soon`. To use a site's own symbol as its icon, add it as a `<symbol>` to [`assets/svg/resources/icons.svg`](./assets/svg/resources/icons.svg), drawn without colours (the page colours the icons), and set `logo: /assets/svg/resources/icons.svg#<symbol id>`.
2. The pages themselves need no change.

### Add a publication
You can add a publication in the [`_data/publications.yml`](./_data/publications.yml) file using the template you find at the top of the file.

- Each publication must be linked to a destination -- conference, journal etc: get an existing destination ID from [`_data/destinations.yml`](./_data/destinations.yml) or [add a new destination](https://github.com/aleph-fbk/aleph-fbk.github.io?tab=readme-ov-file#add-a-destination).
- For each author, get an existing person ID from [`_data/people.yml`](./_data/people.yml) or [add a new person](https://github.com/aleph-fbk/aleph-fbk.github.io?tab=readme-ov-file#add-a-person).
- Add the ID of the new publication to any related [`_collaborations`](./_collaborations/), [`_projects`](./_projects/), or [`_tools`](./_tools/). Each of these pages has a *publications* section listing the IDs of related publications.

> **How to define tags for a publication?** You can (*i*) check the tags already existing in [`_data/tags.yml`](./_data/tags.yml) or (*ii*) use the keywords of the publication as tags or (*iii*) you can create new tags (but only if strictly necessary), either by defining them manually or by asking an AI (e.g., ChatGPT) to extract them from the abstract. A publication should have no less than 2 tags and no more than 5 tags.

### Add a tag
This website implements a filtering system for publications based on tags. You can add a tag in the [`_data/tags.yml`](./_data/tags.yml) file using the template you find at the top of the file.

### Add a destination
You can add a destination (e.g., conference, journal) in the [`_data/destinations.yml`](./_data/destinations.yml) file using the template you find at the top of the file. 

### Add a project
You can add a project by creating a new file in [`_projects`](./_projects/) following the [**template**](./_projects/_template.md) and naming it accordingly.

### Add a collaboration
You can add a collaboration by creating a new file in [`_collaborations`](./_collaborations/) following the [**template**](./_collaborations/_template.md) and naming it accordingly.

### Add a dissemination
You can add a dissemination activity in the [`_data/dissemination.yml`](./_data/dissemination.yml) file using the template you find at the top of the file. 

### Add Teaching
You can add a teaching activity in the [`_data/teaching.yml`](./_data/teaching.yml) file using the template you find at the top of the file. 

### Add a complementary material
You can add a complementary material (e.g., for a publication) by creating a new file in [`__complementary`](./__complementary/) following the [**template**](./__complementary/_template.md) and naming it accordingly. The page will **not** be listed on the website, but the link can be used in papers or other publications: `https://aleph.github.io/complementary/<name_of_the_complementary_file>`.



# Special operations

### Add an event
You can add an event by creating a new folder named `[EventAcronym]` in [`_events`](./_events/) and then creating, within the new folder `[EventAcronym]`, a new file following the [**template**](./_events/_template.md) and naming it `index.md`.

To display a menu on the right part of the page (e.g., to link other subpages) you need to create a new file called `[EventAcronym].yml` and place it in the [`_data/menus`](_data/menus) folder. The file should have this structure:
```yaml
- label:                # Label to be display on top of the menu
  items:
    # Repeat the following structure for each page
    - name:             # Name of the page
      link:             # Link to the page
```


### Topics linked to the graph in the homepage
The graph in the homepage is built from the publication tags, so it never needs editing by hand:

- every tag in the [**tags file**](./_data/tags.yml) that at least one publication uses is a node. Areas are the broad lines of work: where it is applied (`kind: application`, e.g. E-Voting) or the research line it belongs to (`kind: research`, e.g. Access Control); they are the big vermillion and blue nodes. Topics (`kind: technique`) are the specific techniques or methods, the small green nodes (Okabe-Ito colours). Every publication should have at least one area. The `icon` and the optional `page` of a tag set the node's icon and the page it opens; without a `page`, a node opens the Publications page filtered on that tag;
- two tags are joined by a line when at least one publication carries both (lines between two areas are not drawn);
- the size of a node and the number on it show how many publications have that tag (ALEPH publications from 2018 on, as listed on the Publications page): the area of the circle is proportional to that number, on the same scale for areas and topics.

To add a topic, add it to the [**tags file**](./_data/tags.yml) (the file explains the fields) and tag the relevant publications in the [**publications file**](./_data/publications.yml). The data is collected by [`assets/json/research-graph.json`](./assets/json/research-graph.json) and drawn by [`assets/js/d3Graph.js`](./assets/js/d3Graph.js).






# Currently disabled operations

### News
We have decided to permanently remove the news from the ALEPH's website (see [issue #2](https://github.com/aleph-fbk/aleph-fbk.github.io/issues/2)).

### Internship and thesis offers
All Internship and thesis offers of the center for cybersecurity are published in the [**center for cybersecurity website**](https://cs.fbk.eu/).
